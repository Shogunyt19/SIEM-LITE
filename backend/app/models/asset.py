import uuid
from datetime import datetime

from sqlalchemy import String, DateTime, JSON, func, Integer
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.dialects.postgresql import UUID, ARRAY

from app.core.database import Base


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    type: Mapped[str] = mapped_column(String(100), nullable=False, default="server")
    ip_cidr: Mapped[list] = mapped_column(ARRAY(String), nullable=True, default=list)
    hostname: Mapped[str] = mapped_column(String(255), nullable=True)
    labels: Mapped[dict] = mapped_column(JSON, nullable=True, default=dict)
    criticality: Mapped[str] = mapped_column(
        String(50), nullable=False, default="medium"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
