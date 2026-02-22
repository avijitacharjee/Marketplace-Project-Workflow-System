from datetime import datetime
from pydantic import BaseModel, Field

from app.models.enums import TaskStatus


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    deadline: datetime | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=255)
    description: str | None = None
    deadline: datetime | None = None
    status: TaskStatus | None = None


class TaskResponse(BaseModel):
    id: str
    project_id: str
    title: str
    description: str | None = None
    deadline: datetime | None = None
    status: TaskStatus
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TaskListResponse(BaseModel):
    tasks: list[TaskResponse]
    total: int
