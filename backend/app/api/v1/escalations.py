from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams, get_current_user, get_db, page_params, require_roles
from app.core.pagination import build_meta
from app.core.schemas import Envelope, ListEnvelope
from app.db.enums import UserRole
from app.schemas.policy import (
    ChronicComplaintItem,
    OverdueComplaintItem,
    SLAPolicyCreateRequest,
    SLAPolicyResponse,
    SLAPolicyUpdateRequest,
)
from app.services.escalation_service import EscalationService

router = APIRouter(prefix="/sla-policies", tags=["escalations"])


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[SLAPolicyResponse],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def create_policy(
    body: SLAPolicyCreateRequest, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await EscalationService(db).create(requester=current_user, body=body)
    return Envelope(data=data)


@router.get("", response_model=ListEnvelope[SLAPolicyResponse])
async def list_policies(
    params: PageParams = Depends(page_params),
    category_id: int | None = Query(default=None, alias="categoryId"),
    _: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items, total = await EscalationService(db).list(params, category_id=category_id)
    return ListEnvelope(data=items, meta=build_meta(params=params, total_items=total))


@router.get("/{policy_id}", response_model=Envelope[SLAPolicyResponse])
async def get_policy(policy_id: int, _: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await EscalationService(db).get(policy_id)
    return Envelope(data=data)


@router.patch(
    "/{policy_id}",
    response_model=Envelope[SLAPolicyResponse],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def update_policy(policy_id: int, body: SLAPolicyUpdateRequest, db: AsyncSession = Depends(get_db)):
    data = await EscalationService(db).update(policy_id=policy_id, body=body)
    return Envelope(data=data)


@router.get("/{policy_id}/overdue-complaints", response_model=Envelope[list[OverdueComplaintItem]])
async def get_overdue_complaints(
    policy_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await EscalationService(db).get_overdue_complaints(policy_id=policy_id, requester=current_user)
    return Envelope(data=data)


@router.get("/{policy_id}/chronic-complaints", response_model=Envelope[list[ChronicComplaintItem]])
async def get_chronic_complaints(
    policy_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await EscalationService(db).get_chronic_complaints(policy_id=policy_id, requester=current_user)
    return Envelope(data=data)
