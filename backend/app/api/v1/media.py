import io

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user, get_db
from app.core.schemas import Envelope
from app.db.enums import EvidenceType
from app.schemas.media import MediaResponse
from app.services.media_service import MediaService

router = APIRouter(tags=["media"])


@router.post(
    "/complaints/{complaint_id}/media", status_code=status.HTTP_201_CREATED, response_model=Envelope[MediaResponse]
)
async def upload_media(
    complaint_id: int,
    file: UploadFile = File(...),
    media_type: EvidenceType = Form(..., alias="mediaType"),
    remarks: str | None = Form(default=None),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    content = await file.read()
    data = await MediaService(db).upload(
        complaint_id=complaint_id,
        requester=current_user,
        filename=file.filename or "upload",
        content=content,
        content_type=file.content_type or "application/octet-stream",
        media_type=media_type,
        remarks=remarks,
    )
    return Envelope(data=data)


@router.get("/complaints/{complaint_id}/media", response_model=Envelope[list[MediaResponse]])
async def list_media(
    complaint_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await MediaService(db).list_for_complaint(complaint_id=complaint_id, requester=current_user)
    return Envelope(data=data)


@router.get("/media/{media_id}", response_model=Envelope[MediaResponse])
async def get_media(
    media_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await MediaService(db).get(media_id=media_id, requester=current_user)
    return Envelope(data=data)


@router.get("/media/{media_id}/content")
async def get_media_content(
    media_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    content, content_type = await MediaService(db).get_content(media_id=media_id, requester=current_user)
    return StreamingResponse(io.BytesIO(content), media_type=content_type)


@router.delete("/media/{media_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_media(
    media_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    await MediaService(db).delete(media_id=media_id, requester=current_user)
