from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user, get_db, require_roles
from app.core.schemas import Envelope
from app.db.enums import UserRole
from app.schemas.complaint import CategoryCreateRequest, CategoryResponse, IssueTypeResponse
from app.services.category_service import CategoryService

router = APIRouter(prefix="/categories", tags=["categories"])


@router.get("", response_model=Envelope[list[CategoryResponse]])
async def list_categories(_: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await CategoryService(db).list()
    return Envelope(data=data)


@router.get("/public", response_model=Envelope[list[CategoryResponse]])
async def list_public_categories(db: AsyncSession = Depends(get_db)):
    data = await CategoryService(db).list()
    return Envelope(data=data)


@router.get("/issue-types", response_model=Envelope[list[IssueTypeResponse]])
async def list_all_issue_types(db: AsyncSession = Depends(get_db)):
    data = await CategoryService(db).list_issue_types(category_id=None)
    return Envelope(data=data)


@router.get("/{category_id}/issue-types", response_model=Envelope[list[IssueTypeResponse]])
async def list_category_issue_types(category_id: int, db: AsyncSession = Depends(get_db)):
    data = await CategoryService(db).list_issue_types(category_id=category_id)
    return Envelope(data=data)


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[CategoryResponse],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def create_category(body: CategoryCreateRequest, db: AsyncSession = Depends(get_db)):
    data = await CategoryService(db).create(body)
    return Envelope(data=data)
