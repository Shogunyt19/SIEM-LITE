import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class RuleCreate(BaseModel):
    title: str
    description: Optional[str] = None
    sigma_yaml: str
    severity: str = "medium"
    status: str = "active"
    enabled: bool = True
    author: Optional[str] = None
    tags: Optional[str] = None
    logsource_category: Optional[str] = None
    logsource_product: Optional[str] = None


class RuleUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    sigma_yaml: Optional[str] = None
    severity: Optional[str] = None
    status: Optional[str] = None
    enabled: Optional[bool] = None
    author: Optional[str] = None
    tags: Optional[str] = None


class RuleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: Optional[str] = None
    sigma_yaml: str
    elastic_query: Optional[str] = None
    severity: str
    status: str
    enabled: bool
    author: Optional[str] = None
    tags: Optional[str] = None
    logsource_category: Optional[str] = None
    logsource_product: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class CompileResult(BaseModel):
    success: bool
    elastic_query: Optional[dict] = None
    error: Optional[str] = None
