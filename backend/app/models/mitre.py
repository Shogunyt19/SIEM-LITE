import uuid
from sqlalchemy import String, Text, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.dialects.postgresql import ARRAY, UUID

from app.core.database import Base


class MitreTechnique(Base):
    __tablename__ = "mitre_techniques"

    id: Mapped[str] = mapped_column(String(20), primary_key=True)  # e.g. T1059.001
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    tactic: Mapped[str] = mapped_column(String(100), nullable=False)
    platform: Mapped[list] = mapped_column(ARRAY(String), nullable=True, default=list)
    description: Mapped[str] = mapped_column(Text, nullable=True)


class RuleMitreMapping(Base):
    __tablename__ = "rule_mitre_mapping"

    rule_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("sigma_rules.id", ondelete="CASCADE"), primary_key=True
    )
    technique_id: Mapped[str] = mapped_column(
        String(20), ForeignKey("mitre_techniques.id", ondelete="CASCADE"), primary_key=True
    )
