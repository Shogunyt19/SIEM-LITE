import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class AssetCreate(BaseModel):
    name: str
    type: str = "server"
    ip_cidr: Optional[list[str]] = None
    hostname: Optional[str] = None
    labels: Optional[dict] = None
    criticality: str = "medium"


class AssetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    type: str
    ip_cidr: Optional[list[str]] = None
    hostname: Optional[str] = None
    labels: Optional[dict] = None
    criticality: str
    created_at: datetime
