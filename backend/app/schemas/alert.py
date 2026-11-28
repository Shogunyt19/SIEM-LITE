import uuid
from datetime import datetime
from typing import Optional, Any

from pydantic import BaseModel, ConfigDict


class AlertOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    rule_id: Optional[uuid.UUID] = None
    rule_title: Optional[str] = None
    severity: str
    status: str
    asset_id: Optional[uuid.UUID] = None
    asset_name: Optional[str] = None
    source_event: Optional[dict] = None
    enrichment: Optional[dict] = None
    assignee: Optional[str] = None
    es_doc_id: Optional[str] = None
    mitre_techniques: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None


class AlertUpdate(BaseModel):
    status: Optional[str] = None
    assignee: Optional[str] = None


class CommentCreate(BaseModel):
    body: str


class CommentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    alert_id: uuid.UUID
    author: str
    body: str
    created_at: datetime


class AlertStats(BaseModel):
    total: int
    by_severity: dict[str, int]
    by_status: dict[str, int]
    alerts_per_day: list[dict[str, Any]]
    top_rules: list[dict[str, Any]]
