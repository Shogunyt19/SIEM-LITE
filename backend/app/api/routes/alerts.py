import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_

from app.core.database import get_db
from app.models.alert import Alert, AlertComment
from app.models.sigma_rule import SigmaRule
from app.schemas.alert import AlertOut, AlertUpdate, CommentCreate, CommentOut, AlertStats
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter()


@router.get("", response_model=dict)
async def list_alerts(
    status: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    rule_id: Optional[uuid.UUID] = Query(None),
    asset_id: Optional[uuid.UUID] = Query(None),
    from_dt: Optional[datetime] = Query(None, alias="from"),
    to_dt: Optional[datetime] = Query(None, alias="to"),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    filters = []
    if status:
        filters.append(Alert.status == status)
    if severity:
        filters.append(Alert.severity == severity)
    if rule_id:
        filters.append(Alert.rule_id == rule_id)
    if asset_id:
        filters.append(Alert.asset_id == asset_id)
    if from_dt:
        filters.append(Alert.created_at >= from_dt)
    if to_dt:
        filters.append(Alert.created_at <= to_dt)

    total_q = await db.execute(select(func.count()).select_from(Alert).where(and_(*filters)))
    total = total_q.scalar_one()

    offset = (page - 1) * size
    result = await db.execute(
        select(Alert).where(and_(*filters)).order_by(Alert.created_at.desc()).offset(offset).limit(size)
    )
    alerts = result.scalars().all()

    return {
        "total": total,
        "page": page,
        "size": size,
        "items": [AlertOut.model_validate(a) for a in alerts],
    }


@router.get("/stats/summary", response_model=AlertStats)
async def alert_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Total count
    total_q = await db.execute(select(func.count()).select_from(Alert))
    total = total_q.scalar_one()

    # By severity
    sev_q = await db.execute(select(Alert.severity, func.count()).group_by(Alert.severity))
    by_severity = {row[0]: row[1] for row in sev_q.all()}

    # By status
    stat_q = await db.execute(select(Alert.status, func.count()).group_by(Alert.status))
    by_status = {row[0]: row[1] for row in stat_q.all()}

    # Alerts per day last 7 days
    seven_days_ago = datetime.now(timezone.utc) - timedelta(days=7)
    daily_q = await db.execute(
        select(
            func.date_trunc("day", Alert.created_at).label("day"),
            func.count().label("count"),
        )
        .where(Alert.created_at >= seven_days_ago)
        .group_by("day")
        .order_by("day")
    )
    alerts_per_day = [{"day": str(row[0]), "count": row[1]} for row in daily_q.all()]

    # Top rules
    top_q = await db.execute(
        select(Alert.rule_title, func.count().label("count"))
        .where(Alert.rule_title.isnot(None))
        .group_by(Alert.rule_title)
        .order_by(func.count().desc())
        .limit(5)
    )
    top_rules = [{"rule": row[0], "count": row[1]} for row in top_q.all()]

    return AlertStats(
        total=total,
        by_severity=by_severity,
        by_status=by_status,
        alerts_per_day=alerts_per_day,
        top_rules=top_rules,
    )


@router.get("/{alert_id}", response_model=AlertOut)
async def get_alert(
    alert_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Alert).where(Alert.id == alert_id))
    alert = result.scalar_one_or_none()
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found")
    return alert


@router.patch("/{alert_id}", response_model=AlertOut)
async def update_alert(
    alert_id: uuid.UUID,
    update: AlertUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Alert).where(Alert.id == alert_id))
    alert = result.scalar_one_or_none()
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found")

    if update.status is not None:
        alert.status = update.status
        if update.status == "resolved":
            alert.resolved_at = datetime.now(timezone.utc)
    if update.assignee is not None:
        alert.assignee = update.assignee

    await db.commit()
    await db.refresh(alert)
    return alert


@router.post("/{alert_id}/comments", response_model=CommentOut)
async def add_comment(
    alert_id: uuid.UUID,
    comment_data: CommentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Alert).where(Alert.id == alert_id))
    alert = result.scalar_one_or_none()
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found")

    comment = AlertComment(
        id=uuid.uuid4(),
        alert_id=alert_id,
        author=current_user.email,
        body=comment_data.body,
    )
    db.add(comment)
    await db.commit()
    await db.refresh(comment)
    return comment
