from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies.auth import get_current_user, require_role
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskResponse,
    TaskListResponse,
)
from app.services.task import (
    create_task,
    list_tasks,
    get_task,
    update_task,
    delete_task,
)

router = APIRouter(prefix="/projects/{project_id}/tasks", tags=["Tasks"])


@router.post("", response_model=TaskResponse, status_code=201)
async def create(
    project_id: str,
    data: TaskCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.SOLVER)),
):
    """Create a task/sub-module for a project. Assigned solver only."""
    return await create_task(db, current_user, project_id, data)


@router.get("", response_model=TaskListResponse)
async def get_all(
    project_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """List all tasks for a project."""
    tasks, total = await list_tasks(db, project_id, skip=skip, limit=limit)
    return TaskListResponse(tasks=tasks, total=total)


@router.get("/{task_id}", response_model=TaskResponse)
async def get_one(
    project_id: str,
    task_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Get a specific task."""
    return await get_task(db, task_id)


@router.patch("/{task_id}", response_model=TaskResponse)
async def update(
    project_id: str,
    task_id: str,
    data: TaskUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.SOLVER)),
):
    """Update a task. Assigned solver only."""
    return await update_task(db, task_id, current_user, data)


@router.delete("/{task_id}", status_code=204)
async def delete(
    project_id: str,
    task_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.SOLVER)),
):
    """Delete a task. Only 'todo' tasks can be deleted."""
    await delete_task(db, task_id, current_user)
