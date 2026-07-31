from sqlalchemy import select

from app.db.enums import EvidenceRole
from app.db.models.evidence import Evidence
from app.repositories.base import BaseRepository


class EvidenceRepository(BaseRepository):
    async def get_by_id(self, evidence_id: int) -> Evidence | None:
        return await self.db.scalar(select(Evidence).where(Evidence.evidence_id == evidence_id))

    async def list_for_complaint(self, complaint_id: int) -> list[Evidence]:
        result = await self.db.scalars(
            select(Evidence).where(Evidence.complaint_id == complaint_id).order_by(Evidence.uploaded_at)
        )
        return list(result.all())

    async def get_first_submission_evidence(self, complaint_id: int) -> Evidence | None:
        """Resolves `resolution_verification.before_evidence_id` (see
        misc/gaps/assumption_tobe_takecared.md: no endpoint ever creates
        BEFORE_RESOLUTION evidence, so we reuse the complaint's original
        SUBMISSION evidence as "before")."""
        return await self.db.scalar(
            select(Evidence)
            .where(Evidence.complaint_id == complaint_id, Evidence.evidence_role == EvidenceRole.SUBMISSION)
            .order_by(Evidence.uploaded_at)
            .limit(1)
        )

    def add(self, evidence: Evidence) -> None:
        self.db.add(evidence)

    async def flush(self) -> None:
        await self.db.flush()

    async def delete(self, evidence: Evidence) -> None:
        await self.db.delete(evidence)
