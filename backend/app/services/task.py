from fastapi import HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.enums import ProjectStatus, TaskStatus
from app.models.project import Project
from app.models.task import Task
from app.models.user import User
from app.schemas.task import TaskCreate, TaskUpdate


async def _get_assigned_project(
    db: AsyncSession, project_id: str, solver: User
) -> Project:
    """Verify the solver is assigned to this project."""
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Project not found."
        )
    if project.assigned_solver_id != solver.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned to this project.",
        )
    return project


async def create_task(
    db: AsyncSession, solver: User, project_id: str, data: TaskCreate
) -> Task:
    project = await _get_assigned_project(db, project_id, solver)

    if project.status not in (ProjectStatus.ASSIGNED, ProjectStatus.IN_PROGRESS):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tasks can only be created for assigned or in-progress projects.",
        )

    # Move project to in_progress on first task creation
    if project.status == ProjectStatus.ASSIGNED:
        project.status = ProjectStatus.IN_PROGRESS

    task = Task(
        project_id=project_id,
        title=data.title,
        description=data.description,
        deadline=data.deadline,
    )
    db.add(task)
    await db.flush()
    await db.refresh(task)
    return task


async def list_tasks(
    db: AsyncSession, project_id: str, skip: int = 0, limit: int = 100
) -> tuple[list[Task], int]:
    count_result = await db.execute(
        select(func.count())
        .select_from(Task)
        .where(Task.project_id == project_id)
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        select(Task)
        .where(Task.project_id == project_id)
        .order_by(Task.created_at.asc())
        .offset(skip)
        .limit(limit)
    )
    tasks = list(result.scalars().all())
    return tasks, total


async def get_task(db: AsyncSession, task_id: str) -> Task:
    result = await db.execute(select(Task).where(Task.id == task_id))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Task not found."
        )
    return task


async def update_task(
    db: AsyncSession, task_id: str, solver: User, data: TaskUpdate
) -> Task:
    task = await get_task(db, task_id)

    # Verify solver is assigned to the project
    await _get_assigned_project(db, task.project_id, solver)

    # Enforce valid status transitions
    if data.status:
        valid_transitions = {
            TaskStatus.TODO: {TaskStatus.IN_PROGRESS},
            TaskStatus.IN_PROGRESS: {TaskStatus.TODO},
            TaskStatus.REJECTED: {TaskStatus.IN_PROGRESS},
        }
        allowed = valid_transitions.get(task.status, set())
        if data.status not in allowed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot transition from '{task.status.value}' to '{data.status.value}'.",
            )

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(task, field, value)

    await db.flush()
    await db.refresh(task)
    return task


async def delete_task(
    db: AsyncSession, task_id: str, solver: User
) -> None:
    task = await get_task(db, task_id)
    await _get_assigned_project(db, task.project_id, solver)

    if task.status not in (TaskStatus.TODO,):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only tasks in 'todo' status can be deleted.",
        )

    await db.delete(task)
    await db.flush()
