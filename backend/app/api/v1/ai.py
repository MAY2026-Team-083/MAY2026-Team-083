from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.api.deps import CurrentUser, get_current_user, get_db
from app.core.exceptions import BadRequestError
from app.core.schemas import Envelope
from app.schemas.ai import (
    ComplaintAnalysisResponse,
    DepartmentClassificationRequest,
    DepartmentClassificationResponse,
    ResolutionVerificationResponse,
)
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


def _is_valid_image_bytes(content: bytes) -> bool:
    if len(content) < 4:
        return False
    if content.startswith(b"\xff\xd8\xff"):
        return True
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return True
    if content.startswith(b"GIF87a") or content.startswith(b"GIF89a"):
        return True
    if content.startswith(b"RIFF") and b"WEBP" in content[:16]:
        return True
    if content.startswith(b"BM"):
        return True
    return False


@router.post("/analyze-complaint", response_model=Envelope[ComplaintAnalysisResponse])
async def analyze_complaint(
    category_id: int | None = Form(default=None),
    issue_type_id: int | None = Form(default=None),
    title: str | None = Form(default=None),
    description: str | None = Form(default=None),
    images: list[UploadFile] = File(default=[]),
    _: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    processed_images: list[tuple[bytes, str]] = []
    MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

    for img in images:
        if not img or not img.filename:
            continue
        mime = img.content_type or "image/jpeg"
        if not mime.startswith("image/"):
            raise BadRequestError(f"File '{img.filename}' must be an image (got {mime!r}).")

        content = await img.read()
        if len(content) > MAX_FILE_SIZE:
            raise BadRequestError(f"File '{img.filename}' exceeds 10 MB size limit.")
        if len(content) == 0:
            raise BadRequestError(f"File '{img.filename}' is an empty file.")
        if not _is_valid_image_bytes(content):
            raise BadRequestError(f"File '{img.filename}' is not a valid or supported image file.")

        processed_images.append((content, mime))

    data = await GeminiService(db).analyze_complaint(
        category_id=category_id,
        issue_type_id=issue_type_id,
        title=title,
        description=description,
        images=processed_images,
    )
    return Envelope(data=data)
