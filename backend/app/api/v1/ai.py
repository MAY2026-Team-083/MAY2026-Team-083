from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.api.deps import CurrentUser, get_current_user, get_db
from app.core.exceptions import BadRequestError
from app.core.schemas import Envelope
from app.schemas.ai import DepartmentClassificationRequest, DepartmentClassificationResponse, ResolutionVerificationResponse
from app.services.gemini_service import GeminiService
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(prefix="/ai", tags=["ai"])


def _require_image(file: UploadFile, *, field_name: str) -> None:
    if not (file.content_type or "").startswith("image/"):
        raise BadRequestError(f"{field_name} must be an image file (got {file.content_type!r}).")


@router.post("/classify-department", response_model=Envelope[DepartmentClassificationResponse])
async def classify_department(
    body: DepartmentClassificationRequest,
    _: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await GeminiService(db).classify_department(complaint_message=body.complaint_message)
    return Envelope(data=data)


@router.post("/verify-resolution", response_model=Envelope[ResolutionVerificationResponse])
async def verify_resolution(
    complaint_message: str = Form(...),
    clearance_message: str | None = Form(default=None),
    image_complaint: UploadFile = File(...),
    image_resolution: UploadFile = File(...),
    _: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _require_image(image_complaint, field_name="image_complaint")
    _require_image(image_resolution, field_name="image_resolution")

    before_bytes = await image_complaint.read()
    after_bytes = await image_resolution.read()

    data = await GeminiService(db).verify_resolution(
        complaint_message=complaint_message,
        clearance_message=clearance_message,
        before_image=before_bytes,
        before_mime_type=image_complaint.content_type or "image/jpeg",
        after_image=after_bytes,
        after_mime_type=image_resolution.content_type or "image/jpeg",
    )
    return Envelope(data=data)
