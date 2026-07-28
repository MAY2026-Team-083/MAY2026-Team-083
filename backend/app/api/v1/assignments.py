from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user, get_db, require_roles
from app.core.schemas import Envelope
from app.db.enums import UserRole
from app.schemas.assignment import AssignmentCreateRequest, AssignmentResponse, AssignmentUpdateRequest
from app.services.assignment_service import AssignmentService

router = APIRouter(tags=["assignments"])


@router.post(
    "/complaints/{complaint_id}/assignments",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[AssignmentResponse],
    dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER))],
)
async def create_assignment(
    complaint_id: int,
    body: AssignmentCreateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AssignmentService(db).create_assignment(complaint_id=complaint_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.get("/complaints/{complaint_id}/assignments", response_model=Envelope[list[AssignmentResponse]])
async def list_assignments(
    complaint_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await AssignmentService(db).list_for_complaint(complaint_id=complaint_id, requester=current_user)
    return Envelope(data=data)


@router.patch(
    "/assignments/{assignment_id}",
    response_model=Envelope[AssignmentResponse],
    dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER))],
)
async def update_assignment(
    assignment_id: int,
    body: AssignmentUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AssignmentService(db).update_assignment(assignment_id=assignment_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.delete(
    "/assignments/{assignment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER))],
)
async def delete_assignment(
    assignment_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    await AssignmentService(db).delete_assignment(assignment_id=assignment_id, requester=current_user)
