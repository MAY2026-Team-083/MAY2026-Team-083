from fastapi import APIRouter, Depends, Query, status

from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user, get_current_user_unrestricted, get_db
from app.core.schemas import Envelope
from app.schemas.user import (
    ChangePasswordRequest,
    ExecutionProviderRegisterRequest,
    QuickStatsResponse,
    RegisterRequest,
    RegisterResponseData,
    RolePermissionsResponse,
    SystemFeedbackRequest,
    SystemFeedbackResponse,
    UserActivityLogResponse,
    UserProfile,
    UserUpdateRequest,
)
from app.services.user_service import UserService

router = APIRouter(prefix="/users", tags=["users"])


@router.post("/register", status_code=status.HTTP_201_CREATED, response_model=Envelope[RegisterResponseData])
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_db)):
    data = await UserService(db).register_citizen(body)
    return Envelope(data=data)


@router.post(
    "/register/execution-provider",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[RegisterResponseData],
)
async def register_execution_provider(
    body: ExecutionProviderRegisterRequest, db: AsyncSession = Depends(get_db)
):
    data = await UserService(db).register_execution_provider(body)
    return Envelope(data=data)


@router.get("/me", response_model=Envelope[UserProfile])
async def get_me(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await UserService(db).get_profile(target_user_id=current_user.user_id, requester=current_user)
    return Envelope(data=data)


@router.get("/me/stats", response_model=Envelope[QuickStatsResponse])
async def get_my_stats(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await UserService(db).get_user_stats(current_user.user_id)
    return Envelope(data=data)


@router.get("/me/activity", response_model=Envelope[list[UserActivityLogResponse]])
async def get_my_activity(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await UserService(db).get_user_activity(current_user.user_id)
    return Envelope(data=data)


@router.post("/me/feedback", status_code=status.HTTP_201_CREATED, response_model=Envelope[SystemFeedbackResponse])
async def submit_feedback(
    body: SystemFeedbackRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await UserService(db).create_feedback(current_user.user_id, body)
    return Envelope(data=data)


@router.get("/me/permissions", response_model=Envelope[RolePermissionsResponse])
async def get_my_permissions(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await UserService(db).get_user_permissions(current_user.user_id)
    return Envelope(data=data)


@router.get("/execution-providers")
async def list_execution_providers(
    department_id: int | None = Query(default=None, alias="departmentId"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await UserService(db).list_execution_providers(department_id=department_id)
    return Envelope(data=data)



@router.get("/{user_id}", response_model=Envelope[UserProfile])
async def get_user(
    user_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await UserService(db).get_profile(target_user_id=user_id, requester=current_user)
    return Envelope(data=data)


@router.patch("/{user_id}", response_model=Envelope[UserProfile])
async def update_user(
    user_id: int,
    body: UserUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await UserService(db).update_profile(target_user_id=user_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.post("/{user_id}/password", status_code=status.HTTP_204_NO_CONTENT)
async def change_password(
    user_id: int,
    body: ChangePasswordRequest,
    current_user: CurrentUser = Depends(get_current_user_unrestricted),
    db: AsyncSession = Depends(get_db),
):
    await UserService(db).change_password(target_user_id=user_id, requester=current_user, body=body)
