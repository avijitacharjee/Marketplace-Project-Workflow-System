from datetime import datetime
from pydantic import BaseModel, Field

from app.models.enums import ProjectStatus
from app.schemas.user import UserResponse


class ProjectCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str = Field(min_length=1)
    budget: float | None = Field(None, gt=0)
    deadline: datetime | None = None


class ProjectUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=255)
    description: str | None = Field(None, min_length=1)
    budget: float | None = Field(None, gt=0)
    deadline: datetime | None = None


class ProjectResponse(BaseModel):
    id: str
    title: str
    description: str
    budget: float | None = None
    deadline: datetime | None = None
    status: ProjectStatus
    buyer_id: str
    assigned_solver_id: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ProjectDetailResponse(ProjectResponse):
    buyer: UserResponse
    assigned_solver: UserResponse | None = None


class ProjectListResponse(BaseModel):
    projects: list[ProjectResponse]
    total: int
