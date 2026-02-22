from fastapi import HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.enums import ProjectStatus, UserRole
from app.models.project import Project
from app.models.user import User
from app.schemas.project import ProjectCreate, ProjectUpdate


async def create_project(
    db: AsyncSession, buyer: User, data: ProjectCreate
) -> Project:
    project = Project(
        title=data.title,
        description=data.description,
        budget=data.budget,
        deadline=data.deadline,
        buyer_id=buyer.id,
    )
    db.add(project)
    await db.flush()
    await db.refresh(project)
    return project


async def list_projects(
    db: AsyncSession,
    status_filter: ProjectStatus | None = None,
    buyer_id: str | None = None,
    skip: int = 0,
    limit: int = 50,
) -> tuple[list[Project], int]:
    query = select(Project)
    count_query = select(func.count()).select_from(Project)

    if status_filter:
        query = query.where(Project.status == status_filter)
        count_query = count_query.where(Project.status == status_filter)

    if buyer_id:
        query = query.where(Project.buyer_id == buyer_id)
        count_query = count_query.where(Project.buyer_id == buyer_id)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    result = await db.execute(
        query.order_by(Project.created_at.desc()).offset(skip).limit(limit)
    )
    projects = list(result.scalars().all())
    return projects, total


async def get_project_detail(db: AsyncSession, project_id: str) -> Project:
    result = await db.execute(
        select(Project)
        .options(selectinload(Project.buyer), selectinload(Project.assigned_solver))
        .where(Project.id == project_id)
    )
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Project not found."
        )
    return project


async def update_project(
    db: AsyncSession, project_id: str, buyer: User, data: ProjectUpdate
) -> Project:
    project = await get_project_detail(db, project_id)

    if project.buyer_id != buyer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update your own projects.",
        )

    if project.status != ProjectStatus.OPEN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only open projects can be edited.",
        )

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(project, field, value)

    await db.flush()
    await db.refresh(project)
    return project


async def delete_project(
    db: AsyncSession, project_id: str, user: User
) -> None:
    project = await get_project_detail(db, project_id)

    is_owner = project.buyer_id == user.id
    is_admin = user.role == UserRole.ADMIN

    if not is_owner and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own projects.",
        )

    if project.status not in (ProjectStatus.OPEN,):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only open projects can be deleted.",
        )

    await db.delete(project)
    await db.flush()
