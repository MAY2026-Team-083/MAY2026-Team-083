from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError
from app.core.security import utc_now_naive
from app.db.enums import (
    ComplaintStatus,
    EvidenceRole,
    EvidenceType,
    FinalDecision,
    NotificationEvent,
    WorkStatus,
)
from app.db.models.complaint import ComplaintStatusHistory
from app.db.models.evidence import Evidence
from app.db.models.verification import ResolutionVerification
from app.repositories.assignment_repo import AssignmentRepository
from app.repositories.complaint_repo import ComplaintRepository
from app.repositories.evidence_repo import EvidenceRepository
from app.repositories.user_repo import UserRepository
from app.repositories.verification_repo import VerificationRepository
from app.repositories.work_order_repo import WorkOrderRepository
from app.schemas.verification import CloseComplaintResponseData, ReturnWorkOrderRequest, VerificationResponse, VerifyRequest
from app.services.ai_suggestions import NoOpResolutionScorer, ResolutionScorer
from app.services.state_machine import assert_complaint_transition, assert_work_order_transition
from app.services.storage import get_storage_backend
from app.services.storage.base import StorageBackend


def _to_response(v: ResolutionVerification) -> VerificationResponse:
    return VerificationResponse(
        verification_id=v.verification_id,
        work_order_id=v.work_order_id,
        complaint_id=v.complaint_id,
        before_evidence_id=v.before_evidence_id,
        after_evidence_id=v.after_evidence_id,
        final_decision=v.final_decision,
        decided_by=v.decided_by,
        decided_at=v.decided_at,
        created_at=v.created_at,
    )


class VerificationService:
    def __init__(
        self, db: AsyncSession, *, storage: StorageBackend | None = None, scorer: ResolutionScorer | None = None
    ) -> None:
        self.db = db
        self.work_orders = WorkOrderRepository(db)
        self.assignments = AssignmentRepository(db)
        self.complaints = ComplaintRepository(db)
        self.evidence = EvidenceRepository(db)
        self.verifications = VerificationRepository(db)
        self.users = UserRepository(db)
        self.storage = storage or get_storage_backend()
        self.scorer = scorer or NoOpResolutionScorer()

    async def _officer_owns_work_order(self, requester: CurrentUser, department_id: int) -> None:
        officer = await self.users.get_officer(requester.user_id)
        if officer is None or officer.department_id != department_id:
            raise ForbiddenError("Only an officer in the owning department may perform this action.")

    async def submit_completion_proof(
        self,
        *,
        work_order_id: int,
        requester: CurrentUser,
        filename: str,
        content: bytes,
        content_type: str,
        remarks: str | None,
    ) -> VerificationResponse:
        work_order = await self.work_orders.get_by_id(work_order_id)
        if work_order is None:
            raise NotFoundError("Work order not found.")
        if work_order.execution_provider_id != requester.user_id:
            raise ForbiddenError("Not the assigned execution provider for this work order.")

        assignment = await self.assignments.get_by_id(work_order.assignment_id)
        if assignment is None:
            raise NotFoundError("Assignment not found.")
        complaint = await self.complaints.get_by_id(assignment.complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")

        assert_work_order_transition(work_order.work_status, WorkStatus.COMPLETED)

        after_url = await self.storage.save(filename=filename, content=content, content_type=content_type)
        after_evidence = Evidence(
            complaint_id=complaint.complaint_id,
            work_order_id=work_order_id,
            evidence_type=EvidenceType.IMAGE,
            evidence_role=EvidenceRole.AFTER_RESOLUTION,
            media_url=after_url,
            uploaded_by=requester.user_id,
        )
        self.evidence.add(after_evidence)
        await self.evidence.flush()

        # Resolved ambiguity (see misc/gaps/...): no endpoint ever creates
        # BEFORE_RESOLUTION evidence, so we reuse the complaint's original
        # SUBMISSION evidence as "before".
        before_evidence = await self.evidence.get_first_submission_evidence(complaint.complaint_id)

        ai_score, ai_verdict = await self.scorer.score(
            before_url=before_evidence.media_url if before_evidence else None,
            after_url=after_url,
            description=complaint.description,
        )

        verification = ResolutionVerification(
            complaint_id=complaint.complaint_id,
            work_order_id=work_order_id,
            before_evidence_id=before_evidence.evidence_id if before_evidence else None,
            after_evidence_id=after_evidence.evidence_id,
            ai_match_score=ai_score,
            ai_verdict=ai_verdict,
        )
        self.verifications.add(verification)

        work_order.work_status = WorkStatus.COMPLETED
        work_order.completed_at = utc_now_naive()

        assert_complaint_transition(complaint.status, ComplaintStatus.RESOLVED)
        complaint.status = ComplaintStatus.RESOLVED

        await self.verifications.commit()
        return _to_response(verification)

    async def get_verification(self, *, work_order_id: int, requester: CurrentUser) -> VerificationResponse:
        work_order = await self.work_orders.get_by_id(work_order_id)
        if work_order is None:
            raise NotFoundError("Work order not found.")
        if requester.role.value == "EXECUTION_PROVIDER" and work_order.execution_provider_id != requester.user_id:
            raise ForbiddenError("Not the assigned execution provider for this work order.")

        verification = await self.verifications.get_by_work_order(work_order_id)
        if verification is None:
            raise NotFoundError("No verification record for this work order.")
        return _to_response(verification)

    async def verify(self, *, work_order_id: int, requester: CurrentUser, body: VerifyRequest) -> VerificationResponse:
        work_order = await self.work_orders.get_by_id(work_order_id)
        if work_order is None:
            raise NotFoundError("Work order not found.")
        assignment = await self.assignments.get_by_id(work_order.assignment_id)
        if assignment is None:
            raise NotFoundError("Assignment not found.")
        await self._officer_owns_work_order(requester, assignment.department_id)

        if work_order.work_status != WorkStatus.COMPLETED:
            raise ConflictError("Work order must be COMPLETED before it can be verified.")

        complaint = await self.complaints.get_by_id(assignment.complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")

        verification = await self.verifications.get_by_work_order(work_order_id)
        if verification is None:
            raise NotFoundError("No verification record for this work order.")

        assert_complaint_transition(complaint.status, ComplaintStatus.VERIFIED)
        complaint.status = ComplaintStatus.VERIFIED

        verification.final_decision = FinalDecision.APPROVED
        verification.decided_by = requester.user_id
        verification.decided_at = utc_now_naive()

        await self.verifications.commit()

        from app.services.notification_service import NotificationService

        recipients = [complaint.citizen_id]
        if work_order.execution_provider_id is not None:
            recipients.append(work_order.execution_provider_id)
        await NotificationService(self.db).notify_event(
            event_type=NotificationEvent.COMPLAINT_VERIFIED,
            complaint_id=complaint.complaint_id,
            recipient_user_ids=recipients,
            message=f"Complaint {complaint.docket_number} has been verified.",
        )

        return _to_response(verification)

    async def return_work_order(
        self, *, work_order_id: int, requester: CurrentUser, body: ReturnWorkOrderRequest
    ) -> VerificationResponse:
        work_order = await self.work_orders.get_by_id(work_order_id)
        if work_order is None:
            raise NotFoundError("Work order not found.")
        assignment = await self.assignments.get_by_id(work_order.assignment_id)
        if assignment is None:
            raise NotFoundError("Assignment not found.")
        await self._officer_owns_work_order(requester, assignment.department_id)

        if work_order.work_status != WorkStatus.COMPLETED:
            raise ConflictError("Work order must be COMPLETED before it can be returned.")

        complaint = await self.complaints.get_by_id(assignment.complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")

        verification = await self.verifications.get_by_work_order(work_order_id)
        if verification is None:
            raise NotFoundError("No verification record for this work order.")

        assert_work_order_transition(work_order.work_status, WorkStatus.RETURNED)
        work_order.work_status = WorkStatus.RETURNED

        assert_complaint_transition(complaint.status, ComplaintStatus.IN_PROGRESS)
        complaint.status = ComplaintStatus.IN_PROGRESS

        verification.final_decision = FinalDecision.REWORK_REQUIRED
        verification.decided_by = requester.user_id
        verification.decided_at = utc_now_naive()

        await self.verifications.commit()

        if work_order.execution_provider_id is not None:
            from app.services.notification_service import NotificationService

            await NotificationService(self.db).notify_event(
                event_type=NotificationEvent.PROGRESS_UPDATED,
                complaint_id=complaint.complaint_id,
                recipient_user_ids=[work_order.execution_provider_id],
                message=f"Work order for {complaint.docket_number} was returned: {body.remarks}",
            )

        return _to_response(verification)

    async def close_complaint(self, *, complaint_id: int, requester: CurrentUser) -> CloseComplaintResponseData:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")
        if complaint.status != ComplaintStatus.VERIFIED:
            raise ConflictError("Complaint must be VERIFIED before it can be closed.")

        assert_complaint_transition(complaint.status, ComplaintStatus.CLOSED)
        old_status = complaint.status
        complaint.status = ComplaintStatus.CLOSED
        complaint.resolution_date = utc_now_naive()

        self.complaints.add_history_entry(
            ComplaintStatusHistory(
                complaint_id=complaint.complaint_id,
                old_status=old_status,
                new_status=ComplaintStatus.CLOSED,
                updated_by=requester.user_id,
            )
        )
        await self.complaints.commit()

        from app.services.notification_service import NotificationService

        await NotificationService(self.db).notify_event(
            event_type=NotificationEvent.COMPLAINT_CLOSED,
            complaint_id=complaint.complaint_id,
            recipient_user_ids=[complaint.citizen_id],
            message=f"Complaint {complaint.docket_number} has been closed.",
        )

        return CloseComplaintResponseData(
            complaint_id=complaint.complaint_id, status=complaint.status, resolution_date=complaint.resolution_date
        )
