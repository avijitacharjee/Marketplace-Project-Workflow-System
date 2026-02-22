from datetime import datetime, timezone

from fastapi import HTTPException, UploadFile, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.enums import ProjectStatus, SubmissionStatus, TaskStatus
from app.models.project import Project
from app.models.submission import Submission
from app.models.task import Task
from app.models.user import User
from app.schemas.submission import SubmissionReview
from app.utils.file_handler import save_upload_file, validate_zip_file


async def create_submission(
    db: AsyncSession,
    solver: User,
    task_id: str,
    file: UploadFile,
    notes: str | None = None,
) -> Submission:
    # Validate the file
    validate_zip_file(file)

    # Get the task and verify ownership
    result = await db.execute(
        select(Task).options(selectinload(Task.project)).where(Task.id == task_id)
    )
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Task not found."
        )

    if task.project.assigned_solver_id != solver.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned to this project.",
        )

    if task.status not in (TaskStatus.IN_PROGRESS, TaskStatus.REJECTED):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Task must be in 'in_progress' or 'rejected' status to submit work.",
        )

    # Save file
    subfolder = f"projects/{task.project_id}/tasks/{task_id}"
    file_path, file_size = await save_upload_file(file, subfolder)

    # Update task status
    task.status = TaskStatus.SUBMITTED

    submission = Submission(
        task_id=task_id,
        file_path=file_path,
        file_name=file.filename or "submission.zip",
        file_size=file_size,
        notes=notes,
    )
    db.add(submission)
    await db.flush()
    await db.refresh(submission)
    return submission


async def list_submissions(
    db: AsyncSession, task_id: str
) -> tuple[list[Submission], int]:
    count_result = await db.execute(
        select(func.count())
        .select_from(Submission)
        .where(Submission.task_id == task_id)
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        select(Submission)
        .where(Submission.task_id == task_id)
        .order_by(Submission.submitted_at.desc())
    )
    submissions = list(result.scalars().all())
    return submissions, total


async def review_submission(
    db: AsyncSession, submission_id: str, buyer: User, data: SubmissionReview
) -> Submission:
    result = await db.execute(
        select(Submission)
        .options(selectinload(Submission.task).selectinload(Task.project))
        .where(Submission.id == submission_id)
    )
    submission = result.scalar_one_or_none()
    if not submission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Submission not found.",
        )

    project = submission.task.project
    if project.buyer_id != buyer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the project owner can review submissions.",
        )

    if submission.status != SubmissionStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This submission has already been reviewed.",
        )

    if data.status not in (SubmissionStatus.ACCEPTED, SubmissionStatus.REJECTED):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Review status must be 'accepted' or 'rejected'.",
        )

    submission.status = data.status
    submission.feedback = data.feedback
    submission.reviewed_at = datetime.now(timezone.utc)

    # Update task status based on review
    task = submission.task
    if data.status == SubmissionStatus.ACCEPTED:
        task.status = TaskStatus.COMPLETED

        # Check if all tasks in the project are completed
        all_tasks_result = await db.execute(
            select(Task).where(Task.project_id == project.id)
        )
        all_tasks = list(all_tasks_result.scalars().all())
        if all_tasks and all(
            t.status == TaskStatus.COMPLETED
            or (t.id == task.id)  # current task is being completed
            for t in all_tasks
        ):
            project.status = ProjectStatus.COMPLETED
    else:
        task.status = TaskStatus.REJECTED

    await db.flush()
    await db.refresh(submission)
    return submission
