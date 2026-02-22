import uuid
from datetime import datetime

from sqlalchemy import String, Text, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.enums import UserRole


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(255))
    role: Mapped[UserRole] = mapped_column(
        String(20), default=UserRole.SOLVER
    )

    # Solver profile fields
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    skills: Mapped[str | None] = mapped_column(Text, nullable=True)
    portfolio_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    buyer_projects: Mapped[list["Project"]] = relationship(
        "Project", back_populates="buyer", foreign_keys="Project.buyer_id"
    )
    assigned_projects: Mapped[list["Project"]] = relationship(
        "Project",
        back_populates="assigned_solver",
        foreign_keys="Project.assigned_solver_id",
    )
    project_requests: Mapped[list["ProjectRequest"]] = relationship(
        "ProjectRequest", back_populates="solver"
    )
