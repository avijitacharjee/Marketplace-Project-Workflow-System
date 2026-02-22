from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies.auth import require_role
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.submission import (
    SubmissionResponse,
    SubmissionReview,
    SubmissionListResponse,
)
from app.services.submission import (
    create_submission,
    list_submissions,
    review_submission,
)

router = APIRouter(tags=["Submissions"])


@router.post(
    "/projects/{project_id}/tasks/{task_id}/submissions",
    response_model=SubmissionResponse,
    status_code=201,
)
async def submit_work(
    project_id: str,
    task_id: str,
    file: UploadFile = File(...),
    notes: str | None = Form(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.SOLVER)),
):
    """Submit a ZIP file for a task. Assigned solver only."""
    return await create_submission(db, current_user, task_id, file, notes)


@router.get(
    "/projects/{project_id}/tasks/{task_id}/submissions",
    response_model=SubmissionListResponse,
)
async def get_submissions(
    project_id: str,
    task_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_role(UserRole.SOLVER, UserRole.BUYER)),
):
    """List submissions for a task. Buyer or assigned solver."""
    submissions, total = await list_submissions(db, task_id)
    return SubmissionListResponse(submissions=submissions, total=total)


@router.post(
    "/submissions/{submission_id}/review",
    response_model=SubmissionResponse,
)
async def review(
    submission_id: str,
    data: SubmissionReview,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.BUYER)),
):
    """Review a submission (accept/reject). Buyer only."""
    return await review_submission(db, submission_id, current_user, data)
