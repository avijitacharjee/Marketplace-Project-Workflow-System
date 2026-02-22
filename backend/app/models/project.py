import uuid
from datetime import datetime

from sqlalchemy import String, Text, DateTime, ForeignKey, Numeric, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.enums import ProjectStatus


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    title: Mapped[str] = mapped_column(String(255))
    description: Mapped[str] = mapped_column(Text)
    budget: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    deadline: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    status: Mapped[ProjectStatus] = mapped_column(
        String(20), default=ProjectStatus.OPEN
    )

    buyer_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id"), index=True
    )
    assigned_solver_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("users.id"), nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    buyer: Mapped["User"] = relationship(
        "User", back_populates="buyer_projects", foreign_keys=[buyer_id]
    )
    assigned_solver: Mapped["User | None"] = relationship(
        "User",
        back_populates="assigned_projects",
        foreign_keys=[assigned_solver_id],
    )
    requests: Mapped[list["ProjectRequest"]] = relationship(
        "ProjectRequest", back_populates="project", cascade="all, delete-orphan"
    )
    tasks: Mapped[list["Task"]] = relationship(
        "Task", back_populates="project", cascade="all, delete-orphan"
    )
