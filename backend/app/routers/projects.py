from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies.auth import get_current_user, require_role
from app.models.enums import ProjectStatus, UserRole
from app.models.user import User
from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse,
    ProjectDetailResponse,
    ProjectListResponse,
)
from app.services.project import (
    create_project,
    list_projects,
    get_project_detail,
    update_project,
    delete_project,
)

router = APIRouter(prefix="/projects", tags=["Projects"])


@router.post("", response_model=ProjectResponse, status_code=201)
async def create(
    data: ProjectCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.BUYER)),
):
    """Create a new project. Buyer only."""
    return await create_project(db, current_user, data)


@router.get("", response_model=ProjectListResponse)
async def get_all(
    status: ProjectStatus | None = Query(None),
    buyer_id: str | None = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """List projects with optional filters."""
    projects, total = await list_projects(
        db, status_filter=status, buyer_id=buyer_id, skip=skip, limit=limit
    )
    return ProjectListResponse(projects=projects, total=total)


@router.get("/my", response_model=ProjectListResponse)
async def get_my_projects(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.BUYER)),
):
    """Get current buyer's projects."""
    projects, total = await list_projects(
        db, buyer_id=current_user.id, skip=skip, limit=limit
    )
    return ProjectListResponse(projects=projects, total=total)


@router.get("/{project_id}", response_model=ProjectDetailResponse)
async def get_detail(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Get project details with buyer and solver info."""
    return await get_project_detail(db, project_id)


@router.patch("/{project_id}", response_model=ProjectResponse)
async def update(
    project_id: str,
    data: ProjectUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.BUYER)),
):
    """Update a project. Only the owning buyer can update open projects."""
    return await update_project(db, project_id, current_user, data)


@router.delete("/{project_id}", status_code=204)
async def delete(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a project. Only open projects can be deleted by owner or admin."""
    await delete_project(db, project_id, current_user)
