from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.exceptions import BadRequestError, ConflictError, ForbiddenError, NotFoundError, PayloadTooLargeError
from app.db.enums import ComplaintStatus, EvidenceRole, EvidenceType, UserRole
from app.db.models.evidence import Evidence
from app.repositories.complaint_repo import ComplaintRepository
from app.repositories.evidence_repo import EvidenceRepository
from app.schemas.media import MediaResponse
from app.services.complaint_service import ComplaintService
from app.services.storage import get_storage_backend
from app.services.storage.base import StorageBackend

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
_ALLOWED_MEDIA_TYPES = {EvidenceType.IMAGE, EvidenceType.VIDEO}


def _to_response(evidence: Evidence) -> MediaResponse:
    return MediaResponse(
        media_id=evidence.evidence_id,
        complaint_id=evidence.complaint_id,
        media_url=evidence.media_url,
        media_type=evidence.evidence_type,
        uploaded_at=evidence.uploaded_at,
        uploaded_by=evidence.uploaded_by,
    )


class MediaService:
    def __init__(self, db: AsyncSession, *, storage: StorageBackend | None = None) -> None:
        self.db = db
        self.evidence = EvidenceRepository(db)
        self.complaints = ComplaintRepository(db)
        self.storage = storage or get_storage_backend()

    async def upload(
        self,
        *,
        complaint_id: int,
        requester: CurrentUser,
        filename: str,
        content: bytes,
        content_type: str,
        media_type: EvidenceType,
        remarks: str | None,
    ) -> MediaResponse:
        if media_type not in _ALLOWED_MEDIA_TYPES:
            raise BadRequestError("mediaType must be IMAGE or VIDEO.")
        if len(content) > MAX_UPLOAD_BYTES:
            raise PayloadTooLargeError("File exceeds the 10 MB upload limit.")

        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")

        if requester.role == UserRole.CITIZEN:
            if complaint.citizen_id != requester.user_id:
                raise ForbiddenError("Cannot upload media to another citizen's complaint.")
            evidence_role = EvidenceRole.SUBMISSION
        elif requester.role == UserRole.EXECUTION_PROVIDER:
            complaint_service = ComplaintService(self.db)
            if not await complaint_service._provider_has_active_work_order(complaint_id, requester.user_id):
                raise ForbiddenError("No active work order on this complaint.")
            evidence_role = EvidenceRole.PROGRESS_PROOF
        else:
            raise ForbiddenError("Only the submitting citizen or an assigned execution provider may upload media.")

        key = await self.storage.save(filename=filename, content=content, content_type=content_type)

        evidence = Evidence(
            complaint_id=complaint_id,
            evidence_type=media_type,
            evidence_role=evidence_role,
            media_url=key,
            content_type=content_type,
            uploaded_by=requester.user_id,
        )
        self.evidence.add(evidence)
        await self.db.commit()
        return _to_response(evidence)

    async def list_for_complaint(self, *, complaint_id: int, requester: CurrentUser) -> list[MediaResponse]:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")
        await ComplaintService(self.db)._assert_can_view(complaint, requester)

        items = await self.evidence.list_for_complaint(complaint_id)
        return [_to_response(e) for e in items if e.evidence_type in _ALLOWED_MEDIA_TYPES]

    async def get(self, *, media_id: int, requester: CurrentUser) -> MediaResponse:
        evidence = await self.evidence.get_by_id(media_id)
        if evidence is None:
            raise NotFoundError("Media not found.")
        complaint = await self.complaints.get_by_id(evidence.complaint_id)
        if complaint is None:
            raise NotFoundError("Media not found.")
        await ComplaintService(self.db)._assert_can_view(complaint, requester)
        return _to_response(evidence)

    async def get_content(self, *, media_id: int, requester: CurrentUser) -> tuple[bytes, str]:
        evidence = await self.evidence.get_by_id(media_id)
        if evidence is None or not evidence.media_url:
            raise NotFoundError("Media not found.")
        complaint = await self.complaints.get_by_id(evidence.complaint_id)
        if complaint is None:
            raise NotFoundError("Media not found.")
        await ComplaintService(self.db)._assert_can_view(complaint, requester)

        content = await self.storage.load(evidence.media_url)
        return content, evidence.content_type or "application/octet-stream"

    async def get_stream(
        self, *, media_id: int, requester: CurrentUser
    ) -> tuple[AsyncGenerator[bytes, None], str]:
        evidence = await self.evidence.get_by_id(media_id)
        if evidence is None or not evidence.media_url:
            raise NotFoundError("Media not found.")
        complaint = await self.complaints.get_by_id(evidence.complaint_id)
        if complaint is None:
            raise NotFoundError("Media not found.")
        await ComplaintService(self.db)._assert_can_view(complaint, requester)

        stream_gen = self.storage.stream(evidence.media_url)
        return stream_gen, evidence.content_type or "application/octet-stream"

    async def delete(self, *, media_id: int, requester: CurrentUser) -> None:
        evidence = await self.evidence.get_by_id(media_id)
        if evidence is None:
            raise NotFoundError("Media not found.")
        complaint = await self.complaints.get_by_id(evidence.complaint_id)
        if complaint is None or complaint.citizen_id != requester.user_id:
            raise ForbiddenError("Only the submitting citizen may delete this media.")
        if complaint.status != ComplaintStatus.SUBMITTED:
            raise ConflictError("Complaint has already been assigned; media can no longer be deleted.")

        if evidence.media_url:
            await self.storage.delete(evidence.media_url)
        await self.evidence.delete(evidence)
        await self.db.commit()
