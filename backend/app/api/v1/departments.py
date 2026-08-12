from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams, get_current_user, get_db, page_params, require_roles
from app.core.pagination import build_meta
from app.core.schemas import Envelope, ListEnvelope
from app.db.enums import UserRole
from app.schemas.department import (
    DepartmentCreateRequest,
    DepartmentResponse,
    DepartmentUpdateRequest,
    OfficerCreateRequest,
    OfficerCreateResponseData,
    OfficerSummary,
)
from app.services.department_service import DepartmentService

router = APIRouter(prefix="/departments", tags=["departments"])


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[DepartmentResponse],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def create_department(body: DepartmentCreateRequest, db: AsyncSession = Depends(get_db)):
    data = await DepartmentService(db).create(body)
    return Envelope(data=data)


@router.get("", response_model=ListEnvelope[DepartmentResponse])
async def list_departments(
    params: PageParams = Depends(page_params),
    _: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items, total = await DepartmentService(db).list(params)
    return ListEnvelope(data=items, meta=build_meta(params=params, total_items=total))


@router.get("/options", response_model=Envelope[list[DepartmentResponse]])
async def list_department_options(
    current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    items, _ = await DepartmentService(db).list(PageParams(page=1, page_size=1000))
    return Envelope(data=items)


@router.get("/{department_id}", response_model=Envelope[DepartmentResponse])
async def get_department(
    department_id: int, _: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await DepartmentService(db).get(department_id)
    return Envelope(data=data)


@router.patch(
    "/{department_id}",
    response_model=Envelope[DepartmentResponse],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def update_department(department_id: int, body: DepartmentUpdateRequest, db: AsyncSession = Depends(get_db)):
    data = await DepartmentService(db).update(department_id, body)
    return Envelope(data=data)


@router.post(
    "/{department_id}/officers",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[OfficerCreateResponseData],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def add_officer(department_id: int, body: OfficerCreateRequest, db: AsyncSession = Depends(get_db)):
    data = await DepartmentService(db).add_officer(department_id, body)
    return Envelope(data=data)


@router.get("/{department_id}/officers", response_model=Envelope[list[OfficerSummary]])
async def list_officers(
    department_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await DepartmentService(db).list_officers(department_id, current_user)
    return Envelope(data=data)


@router.delete(
    "/{department_id}/officers/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def remove_officer(department_id: int, user_id: int, db: AsyncSession = Depends(get_db)):
    await DepartmentService(db).remove_officer(department_id, user_id)
