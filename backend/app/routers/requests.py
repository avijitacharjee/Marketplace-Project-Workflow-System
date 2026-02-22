from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies.auth import require_role
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.request import (
    RequestCreate,
    RequestResponse,
    RequestDetailResponse,
    RequestListResponse,
)
from app.services.request import (
    create_request,
    list_project_requests,
    accept_request,
    reject_request,
)

router = APIRouter(prefix="/projects/{project_id}/requests", tags=["Requests"])


@router.post("", response_model=RequestResponse, status_code=201)
async def submit_request(
    project_id: str,
    data: RequestCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.SOLVER)),
):
    """Submit a request to work on a project. Solver only."""
    return await create_request(db, current_user, project_id, data)


@router.get("", response_model=RequestListResponse)
async def get_requests(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.BUYER)),
):
    """List all requests for a project. Buyer (project owner) only."""
    requests, total = await list_project_requests(db, project_id, current_user)
    return RequestListResponse(requests=requests, total=total)


@router.post("/{request_id}/accept", response_model=RequestResponse)
async def accept(
    project_id: str,
    request_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.BUYER)),
):
    """Accept a solver's request. Assigns them to the project."""
    return await accept_request(db, request_id, current_user)


@router.post("/{request_id}/reject", response_model=RequestResponse)
async def reject(
    project_id: str,
    request_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_role(UserRole.BUYER)),
):
    """Reject a solver's request."""
    return await reject_request(db, request_id, current_user)
