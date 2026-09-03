from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams, get_current_user, get_db, page_params, require_roles
from app.core.pagination import build_meta
from app.core.schemas import Envelope, ListEnvelope
from app.db.enums import UserRole
from app.schemas.tender import TenderCreateRequest, TenderResponse
from app.services.tender_service import TenderService

router = APIRouter(prefix="/tenders", tags=["tenders"])


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[TenderResponse],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST, UserRole.ADMIN))],
)
async def create_tender(
    body: TenderCreateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await TenderService(db).create_tender(current_user, body)
    return Envelope(data=data)


@router.get("/summary", response_model=Envelope[dict])
async def get_tender_summary(
    department_id: int | None = Query(default=None, alias="departmentId"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await TenderService(db).get_summary(current_user, department_id=department_id)
    return Envelope(data=data)



@router.get("", response_model=ListEnvelope[dict])
async def list_tenders(
    params: PageParams = Depends(page_params),
    status_filter: str | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None),
    department_id: int | None = Query(default=None, alias="departmentId"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items, total = await TenderService(db).list_tenders(
        current_user,
        status=status_filter,
        search=search,
        department_id=department_id,
        page=params.page,
        page_size=params.page_size,
    )
    return ListEnvelope(data=items, meta=build_meta(params=params, total_items=total))


@router.get("/{tender_id}", response_model=Envelope[dict])
async def get_tender(tender_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await TenderService(db).get_tender(tender_id, current_user)
    return Envelope(data=data)