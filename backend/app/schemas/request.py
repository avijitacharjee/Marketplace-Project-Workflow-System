from datetime import datetime
from pydantic import BaseModel

from app.models.enums import RequestStatus
from app.schemas.user import UserResponse


class RequestCreate(BaseModel):
    message: str | None = None


class RequestResponse(BaseModel):
    id: str
    project_id: str
    solver_id: str
    message: str | None = None
    status: RequestStatus
    created_at: datetime

    model_config = {"from_attributes": True}


class RequestDetailResponse(RequestResponse):
    solver: UserResponse


class RequestListResponse(BaseModel):
    requests: list[RequestDetailResponse]
    total: int
