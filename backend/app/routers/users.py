from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies.auth import get_current_user, require_role
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.user import (
    UserResponse,
    UserListResponse,
    RoleAssign,
    ProfileUpdate,
)
from app.services.user import list_users, get_user_by_id, assign_role, update_profile

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=UserListResponse)
async def get_users(
    role: UserRole | None = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_role(UserRole.ADMIN)),
):
    """List all users. Admin only."""
    users, total = await list_users(db, role=role, skip=skip, limit=limit)
    return UserListResponse(users=users, total=total)


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Get a user by ID."""
    return await get_user_by_id(db, user_id)


@router.patch("/{user_id}/role", response_model=UserResponse)
async def change_role(
    user_id: str,
    data: RoleAssign,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_role(UserRole.ADMIN)),
):
    """Assign a role to a user. Admin only."""
    return await assign_role(db, user_id, data.role)


@router.patch("/me/profile", response_model=UserResponse)
async def update_my_profile(
    data: ProfileUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update the current user's profile."""
    return await update_profile(db, current_user, data)
