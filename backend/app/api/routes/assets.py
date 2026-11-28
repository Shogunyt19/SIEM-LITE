import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.models.asset import Asset
from app.models.alert import Alert
from app.schemas.asset import AssetCreate, AssetOut
from app.schemas.alert import AlertOut
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter()


@router.get("", response_model=list[AssetOut])
async def list_assets(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Asset).order_by(Asset.name))
    return result.scalars().all()


@router.post("", response_model=AssetOut, status_code=201)
async def create_asset(
    asset_data: AssetCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    asset = Asset(
        id=uuid.uuid4(),
        name=asset_data.name,
        type=asset_data.type,
        ip_cidr=asset_data.ip_cidr or [],
        hostname=asset_data.hostname,
        labels=asset_data.labels or {},
        criticality=asset_data.criticality,
    )
    db.add(asset)
    await db.commit()
    await db.refresh(asset)
    return asset


@router.get("/{asset_id}", response_model=AssetOut)
async def get_asset(
    asset_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset


@router.get("/{asset_id}/alerts", response_model=list[AlertOut])
async def get_asset_alerts(
    asset_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    asset = result.scalar_one_or_none()
    if asset is None:
        raise HTTPException(status_code=404, detail="Asset not found")

    alerts_result = await db.execute(
        select(Alert).where(Alert.asset_id == asset_id).order_by(Alert.created_at.desc()).limit(50)
    )
    return alerts_result.scalars().all()
