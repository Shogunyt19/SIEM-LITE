import uuid
import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.models.sigma_rule import SigmaRule
from app.schemas.rule import RuleCreate, RuleOut, RuleUpdate, CompileResult
from app.api.deps import get_current_user
from app.models.user import User
from app.services.sigma_translator import sigma_yaml_to_elastic_query
from app.core.elasticsearch import es_client

router = APIRouter()


@router.get("", response_model=list[RuleOut])
async def list_rules(
    enabled: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(SigmaRule)
    if enabled is not None:
        query = query.where(SigmaRule.enabled == enabled)
    result = await db.execute(query.order_by(SigmaRule.created_at.desc()))
    return result.scalars().all()


@router.post("", response_model=RuleOut, status_code=201)
async def create_rule(
    rule_data: RuleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Auto-compile on create
    elastic_query = sigma_yaml_to_elastic_query(rule_data.sigma_yaml)
    elastic_query_str = json.dumps(elastic_query) if elastic_query else None

    rule = SigmaRule(
        id=uuid.uuid4(),
        title=rule_data.title,
        description=rule_data.description,
        sigma_yaml=rule_data.sigma_yaml,
        elastic_query=elastic_query_str,
        severity=rule_data.severity,
        status=rule_data.status,
        enabled=rule_data.enabled,
        author=rule_data.author,
        tags=rule_data.tags,
        logsource_category=rule_data.logsource_category,
        logsource_product=rule_data.logsource_product,
    )
    db.add(rule)
    await db.commit()
    await db.refresh(rule)
    return rule


@router.get("/{rule_id}", response_model=RuleOut)
async def get_rule(
    rule_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(SigmaRule).where(SigmaRule.id == rule_id))
    rule = result.scalar_one_or_none()
    if rule is None:
        raise HTTPException(status_code=404, detail="Rule not found")
    return rule


@router.patch("/{rule_id}", response_model=RuleOut)
async def update_rule(
    rule_id: uuid.UUID,
    update: RuleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(SigmaRule).where(SigmaRule.id == rule_id))
    rule = result.scalar_one_or_none()
    if rule is None:
        raise HTTPException(status_code=404, detail="Rule not found")

    for field, value in update.model_dump(exclude_none=True).items():
        setattr(rule, field, value)

    # Re-compile if sigma_yaml was updated
    if update.sigma_yaml is not None:
        new_query = sigma_yaml_to_elastic_query(rule.sigma_yaml)
        rule.elastic_query = json.dumps(new_query) if new_query else None

    await db.commit()
    await db.refresh(rule)
    return rule


@router.delete("/{rule_id}", status_code=204)
async def delete_rule(
    rule_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(SigmaRule).where(SigmaRule.id == rule_id))
    rule = result.scalar_one_or_none()
    if rule is None:
        raise HTTPException(status_code=404, detail="Rule not found")
    await db.delete(rule)
    await db.commit()


@router.post("/{rule_id}/compile", response_model=CompileResult)
async def compile_rule(
    rule_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(SigmaRule).where(SigmaRule.id == rule_id))
    rule = result.scalar_one_or_none()
    if rule is None:
        raise HTTPException(status_code=404, detail="Rule not found")

    elastic_query = sigma_yaml_to_elastic_query(rule.sigma_yaml)
    if elastic_query is None:
        return CompileResult(success=False, error="Failed to compile Sigma rule to ES query")

    rule.elastic_query = json.dumps(elastic_query)
    await db.commit()
    return CompileResult(success=True, elastic_query=elastic_query)


@router.post("/{rule_id}/test")
async def test_rule(
    rule_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(SigmaRule).where(SigmaRule.id == rule_id))
    rule = result.scalar_one_or_none()
    if rule is None:
        raise HTTPException(status_code=404, detail="Rule not found")
    if not rule.elastic_query:
        raise HTTPException(status_code=400, detail="Rule has not been compiled yet")

    try:
        query = json.loads(rule.elastic_query)
        resp = await es_client.search(
            index="logs-*",
            query=query,
            size=10,
            sort=[{"@timestamp": "desc"}],
        )
        hits = resp["hits"]["hits"]
        return {
            "total_hits": resp["hits"]["total"]["value"],
            "sample_hits": [h["_source"] for h in hits],
        }
    except Exception as e:
        return {"error": str(e), "total_hits": 0, "sample_hits": []}
