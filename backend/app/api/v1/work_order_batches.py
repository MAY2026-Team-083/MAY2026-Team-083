from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user, get_db, require_roles
from app.core.schemas import Envelope
from app.db.enums import UserRole
from app.schemas.work_order import WorkOrderBatchCreateRequest, WorkOrderBatchResponse
from app.services.work_order_service import WorkOrderService

router = APIRouter(prefix="/work-order-batches", tags=["work-order-batches"])


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[WorkOrderBatchResponse],
    dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER))],
)
async def create_batch(
    body: WorkOrderBatchCreateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await WorkOrderService(db).create_batch(requester=current_user, body=body)
    return Envelope(data=data)


@router.get("/{batch_id}", response_model=Envelope[WorkOrderBatchResponse])
async def get_batch(
    batch_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await WorkOrderService(db).get_batch(batch_id=batch_id, requester=current_user)
    return Envelope(data=data)


@router.put(
    "/{batch_id}/work-orders/{work_order_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER))],
)
async def add_work_order_to_batch(
    batch_id: int,
    work_order_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await WorkOrderService(db).add_to_batch(batch_id=batch_id, work_order_id=work_order_id, requester=current_user)


@router.delete(
    "/{batch_id}/work-orders/{work_order_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER))],
)
async def remove_work_order_from_batch(
    batch_id: int,
    work_order_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await WorkOrderService(db).remove_from_batch(batch_id=batch_id, work_order_id=work_order_id, requester=current_user)
