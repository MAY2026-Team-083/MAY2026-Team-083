from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user, get_current_user_unrestricted, get_db
from app.core.schemas import Envelope
from app.schemas.auth import (
    AuthUser,
    ForgotPasswordRequest,
    LoginRequest,
    RefreshRequest,
    ResetPasswordRequest,
    TokenPairData,
)
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=Envelope[TokenPairData])
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    data = await AuthService(db).login(email=body.email, password=body.password)
    return Envelope(data=data)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(current_user: CurrentUser = Depends(get_current_user_unrestricted), db: AsyncSession = Depends(get_db)):
    await AuthService(db).logout(session_id=current_user.session_id)


@router.post("/token/refresh", response_model=Envelope[TokenPairData])
async def refresh_token(body: RefreshRequest, db: AsyncSession = Depends(get_db)):
    data = await AuthService(db).refresh(raw_refresh_token=body.refresh_token)
    return Envelope(data=data)


@router.get("/me", response_model=Envelope[AuthUser])
async def me(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AuthService(db).me(user_id=current_user.user_id)
    return Envelope(data=data)


@router.post("/password/forgot", status_code=status.HTTP_202_ACCEPTED)
async def forgot_password(body: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)):
    await AuthService(db).forgot_password(email=body.email)


@router.post("/password/reset", status_code=status.HTTP_204_NO_CONTENT)
async def reset_password(body: ResetPasswordRequest, db: AsyncSession = Depends(get_db)):
    await AuthService(db).reset_password(reset_token=body.reset_token, new_password=body.new_password)
