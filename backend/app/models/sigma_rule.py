import uuid
from datetime import datetime

from sqlalchemy import String, DateTime, Text, Boolean, func
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.dialects.postgresql import UUID

from app.core.database import Base


class SigmaRule(Base):
    __tablename__ = "sigma_rules"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=True)
    sigma_yaml: Mapped[str] = mapped_column(Text, nullable=False)
    elastic_query: Mapped[str] = mapped_column(Text, nullable=True)
    severity: Mapped[str] = mapped_column(
        String(50), nullable=False, default="medium"
    )
    status: Mapped[str] = mapped_column(
        String(50), nullable=False, default="active"
    )
    enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    author: Mapped[str] = mapped_column(String(255), nullable=True)
    tags: Mapped[str] = mapped_column(Text, nullable=True)  # comma-separated
    logsource_category: Mapped[str] = mapped_column(String(100), nullable=True)
    logsource_product: Mapped[str] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
