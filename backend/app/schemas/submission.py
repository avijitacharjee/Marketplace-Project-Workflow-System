from datetime import datetime
from pydantic import BaseModel

from app.models.enums import SubmissionStatus


class SubmissionResponse(BaseModel):
    id: str
    task_id: str
    file_name: str
    file_size: int
    notes: str | None = None
    status: SubmissionStatus
    feedback: str | None = None
    submitted_at: datetime
    reviewed_at: datetime | None = None

    model_config = {"from_attributes": True}


class SubmissionReview(BaseModel):
    status: SubmissionStatus
    feedback: str | None = None


class SubmissionListResponse(BaseModel):
    submissions: list[SubmissionResponse]
    total: int
