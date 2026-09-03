from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams, get_current_user, get_db, page_params, require_roles
from app.core.pagination import build_meta
from app.core.schemas import Envelope, ListEnvelope
from app.db.enums import UserRole
from app.schemas.project import ProjectCreateRequest, ProjectResponse
from app.services.project_service import ProjectService

router = APIRouter(prefix="/projects", tags=["projects"])


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[ProjectResponse],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST, UserRole.DEPARTMENT_OFFICER, UserRole.ADMIN))],
)
async def create_project(
    body: ProjectCreateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ProjectService(db).create_project(current_user, body)
    return Envelope(data=data)


@router.get("/summary", response_model=Envelope[dict])
async def get_project_summary(
    department_id: int | None = Query(default=None, alias="departmentId"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ProjectService(db).get_summary(current_user, department_id=department_id)
    return Envelope(data=data)



@router.get("", response_model=ListEnvelope[dict])
async def list_projects(
    params: PageParams = Depends(page_params),
    status_filter: str | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None),
    department_id: int | None = Query(default=None, alias="departmentId"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items, total = await ProjectService(db).list_projects(
        current_user,
        status=status_filter,
        search=search,
        department_id=department_id,
        page=params.page,
        page_size=params.page_size,
    )
    return ListEnvelope(data=items, meta=build_meta(params=params, total_items=total))


@router.get("/{project_id}", response_model=Envelope[dict])
async def get_project(project_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await ProjectService(db).get_project(project_id, current_user)
    return Envelope(data=data)