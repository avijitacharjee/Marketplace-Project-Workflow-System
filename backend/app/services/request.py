from fastapi import HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.enums import ProjectStatus, RequestStatus
from app.models.project import Project
from app.models.request import ProjectRequest
from app.models.user import User
from app.schemas.request import RequestCreate


async def create_request(
    db: AsyncSession, solver: User, project_id: str, data: RequestCreate
) -> ProjectRequest:
    # Validate project exists and is open
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Project not found."
        )
    if project.status != ProjectStatus.OPEN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This project is no longer accepting requests.",
        )

    # Check for duplicate request
    existing = await db.execute(
        select(ProjectRequest).where(
            ProjectRequest.project_id == project_id,
            ProjectRequest.solver_id == solver.id,
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already requested to work on this project.",
        )

    request = ProjectRequest(
        project_id=project_id,
        solver_id=solver.id,
        message=data.message,
    )
    db.add(request)
    await db.flush()
    await db.refresh(request)
    return request


async def list_project_requests(
    db: AsyncSession, project_id: str, buyer: User
) -> tuple[list[ProjectRequest], int]:
    # Verify buyer owns the project
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Project not found."
        )
    if project.buyer_id != buyer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the project owner can view requests.",
        )

    count_result = await db.execute(
        select(func.count())
        .select_from(ProjectRequest)
        .where(ProjectRequest.project_id == project_id)
    )
    total = count_result.scalar() or 0

    result = await db.execute(
        select(ProjectRequest)
        .options(selectinload(ProjectRequest.solver))
        .where(ProjectRequest.project_id == project_id)
        .order_by(ProjectRequest.created_at.desc())
    )
    requests = list(result.scalars().all())
    return requests, total


async def accept_request(
    db: AsyncSession, request_id: str, buyer: User
) -> ProjectRequest:
    result = await db.execute(
        select(ProjectRequest)
        .options(selectinload(ProjectRequest.project))
        .where(ProjectRequest.id == request_id)
    )
    req = result.scalar_one_or_none()
    if not req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Request not found.",
        )

    project = req.project
    if project.buyer_id != buyer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the project owner can accept requests.",
        )
    if project.status != ProjectStatus.OPEN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project is no longer open for assignment.",
        )

    # Accept this request
    req.status = RequestStatus.ACCEPTED

    # Assign the solver to the project
    project.assigned_solver_id = req.solver_id
    project.status = ProjectStatus.ASSIGNED

    # Reject all other pending requests for this project
    other_requests = await db.execute(
        select(ProjectRequest).where(
            ProjectRequest.project_id == project.id,
            ProjectRequest.id != request_id,
            ProjectRequest.status == RequestStatus.PENDING,
        )
    )
    for other_req in other_requests.scalars().all():
        other_req.status = RequestStatus.REJECTED

    await db.flush()
    await db.refresh(req)
    return req


async def reject_request(
    db: AsyncSession, request_id: str, buyer: User
) -> ProjectRequest:
    result = await db.execute(
        select(ProjectRequest)
        .options(selectinload(ProjectRequest.project))
        .where(ProjectRequest.id == request_id)
    )
    req = result.scalar_one_or_none()
    if not req:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Request not found.",
        )

    if req.project.buyer_id != buyer.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the project owner can reject requests.",
        )

    if req.status != RequestStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only pending requests can be rejected.",
        )

    req.status = RequestStatus.REJECTED
    await db.flush()
    await db.refresh(req)
    return req
