from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_

from app.core.database import get_db
from app.models.mitre import MitreTechnique
from app.models.alert import Alert
from app.schemas.mitre import TechniqueOut, HeatmapOut, HeatmapCell
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter()


@router.get("/techniques", response_model=list[TechniqueOut])
async def list_techniques(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(MitreTechnique).order_by(MitreTechnique.tactic, MitreTechnique.id))
    return result.scalars().all()


@router.get("/heatmap", response_model=HeatmapOut)
async def mitre_heatmap(
    from_dt: Optional[datetime] = Query(None, alias="from"),
    to_dt: Optional[datetime] = Query(None, alias="to"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Get all techniques
    tech_result = await db.execute(select(MitreTechnique))
    techniques = {t.id: t for t in tech_result.scalars().all()}

    # Get alerts with MITRE techniques
    filters = []
    if from_dt:
        filters.append(Alert.created_at >= from_dt)
    if to_dt:
        filters.append(Alert.created_at <= to_dt)
    filters.append(Alert.mitre_techniques.isnot(None))

    alerts_result = await db.execute(
        select(Alert.mitre_techniques).where(and_(*filters))
    )
    alerts_techs = alerts_result.scalars().all()

    # Count alerts per technique
    technique_counts: dict[str, int] = {}
    for tech_str in alerts_techs:
        if tech_str:
            for tid in tech_str.split(","):
                tid = tid.strip()
                if tid:
                    technique_counts[tid] = technique_counts.get(tid, 0) + 1

    cells = []
    for tech_id, tech in techniques.items():
        count = technique_counts.get(tech_id, 0)
        cells.append(
            HeatmapCell(
                technique_id=tech.id,
                technique_name=tech.name,
                tactic=tech.tactic,
                alert_count=count,
            )
        )

    return HeatmapOut(cells=cells, total_alerts=sum(technique_counts.values()))
