from typing import Optional, Any
from pydantic import BaseModel, ConfigDict


class TechniqueOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    tactic: str
    platform: Optional[list[str]] = None
    description: Optional[str] = None


class HeatmapCell(BaseModel):
    technique_id: str
    technique_name: str
    tactic: str
    alert_count: int


class HeatmapOut(BaseModel):
    cells: list[HeatmapCell]
    total_alerts: int
