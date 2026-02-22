import uuid
from datetime import datetime

from sqlalchemy import String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.enums import RequestStatus


class ProjectRequest(Base):
    __tablename__ = "project_requests"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    project_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("projects.id"), index=True
    )
    solver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id"), index=True
    )
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[RequestStatus] = mapped_column(
        String(20), default=RequestStatus.PENDING
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now()
    )

    # Relationships
    project: Mapped["Project"] = relationship(
        "Project", back_populates="requests"
    )
    solver: Mapped["User"] = relationship(
        "User", back_populates="project_requests"
    )
