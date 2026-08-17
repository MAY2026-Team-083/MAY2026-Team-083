from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError
from app.db.enums import AssignmentRole, ComplaintStatus, NotificationEvent, UserRole
from app.db.models.assignment import Assignment
from app.repositories.assignment_repo import AssignmentRepository
from app.repositories.complaint_repo import ComplaintRepository
from app.repositories.department_repo import DepartmentRepository
from app.repositories.user_repo import UserRepository
from app.schemas.assignment import AssignmentCreateRequest, AssignmentResponse, AssignmentUpdateRequest
from app.services.state_machine import assert_complaint_transition


def _to_response(assignment: Assignment) -> AssignmentResponse:
    return AssignmentResponse(
        assignment_id=assignment.assignment_id,
        complaint_id=assignment.complaint_id,
        department_id=assignment.department_id,
        role=assignment.role,
        priority=assignment.priority,
        severity=assignment.severity,
        assigned_by=assignment.assigned_by,
        assigned_date=assignment.assigned_date,
        completion_deadline=assignment.deadline,
    )


class AssignmentService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.assignments = AssignmentRepository(db)
        self.complaints = ComplaintRepository(db)
        self.departments = DepartmentRepository(db)
        self.users = UserRepository(db)

    async def _assert_officer_in_department(self, requester: CurrentUser, department_id: int) -> None:
        officer = await self.users.get_officer(requester.user_id)
        if officer is None or officer.department_id != department_id:
            raise ForbiddenError("Only an officer in the owning department may perform this action.")

    async def create_assignment(
        self, *, complaint_id: int, requester: CurrentUser, body: AssignmentCreateRequest
    ) -> AssignmentResponse:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")
        if await self.departments.get_by_id(body.department_id) is None:
            raise NotFoundError("Department not found.")

        existing = await self.assignments.list_for_complaint(complaint_id)
        if any(a.department_id == body.department_id for a in existing):
            raise ConflictError("This department is already assigned to this complaint.")

        is_first_assignment = len(existing) == 0
        if is_first_assignment and body.role != AssignmentRole.OWNER:
            raise ConflictError("The first assignment for a complaint must have role OWNER.")
        if not is_first_assignment and body.role == AssignmentRole.OWNER:
            raise ConflictError("This complaint already has an OWNER assignment.")

        if requester.role == UserRole.DEPARTMENT_OFFICER:
            officer = await self.users.get_officer(requester.user_id)
            if officer is None or (
                officer.department_id != body.department_id
                and not any(a.department_id == officer.department_id for a in existing)
            ):
                raise ForbiddenError("Only an officer in the target or assigned department may perform this action.")

        assignment = Assignment(
            complaint_id=complaint_id,
            department_id=body.department_id,
            role=body.role,
            assigned_by=requester.user_id if requester.role == UserRole.DEPARTMENT_OFFICER else None,
            priority=body.priority,
            severity=body.severity,
            deadline=body.completion_deadline,
        )
        self.assignments.add(assignment)

        if is_first_assignment:
            assert_complaint_transition(complaint.status, ComplaintStatus.ASSIGNED)
            complaint.status = ComplaintStatus.ASSIGNED

        await self.assignments.commit()

        from app.services.notification_service import NotificationService

        await NotificationService(self.db).notify_event(
            event_type=NotificationEvent.COMPLAINT_ASSIGNED,
            complaint_id=complaint_id,
            recipient_user_ids=[complaint.citizen_id],
            message=f"Complaint {complaint.docket_number} has been assigned to a department.",
        )

        return _to_response(assignment)

    async def list_for_complaint(self, *, complaint_id: int, requester: CurrentUser) -> list[AssignmentResponse]:
        if await self.complaints.get_by_id(complaint_id) is None:
            raise NotFoundError("Complaint not found.")
        items = await self.assignments.list_for_complaint(complaint_id)
        return [_to_response(a) for a in items]

    async def update_assignment(
        self, *, assignment_id: int, requester: CurrentUser, body: AssignmentUpdateRequest
    ) -> AssignmentResponse:
        assignment = await self.assignments.get_by_id(assignment_id)
        if assignment is None:
            raise NotFoundError("Assignment not found.")
        await self._assert_officer_in_department(requester, assignment.department_id)

        if body.department_id is not None and body.department_id != assignment.department_id:
            existing = await self.assignments.list_for_complaint(assignment.complaint_id)
            if any(a.department_id == body.department_id and a.assignment_id != assignment_id for a in existing):
                raise ConflictError("This department is already assigned to this complaint.")
            assignment.department_id = body.department_id
        if body.priority is not None:
            assignment.priority = body.priority
        if body.severity is not None:
            assignment.severity = body.severity
        if body.completion_deadline is not None:
            assignment.deadline = body.completion_deadline

        await self.assignments.commit()
        return _to_response(assignment)

    async def delete_assignment(self, *, assignment_id: int, requester: CurrentUser) -> None:
        assignment = await self.assignments.get_by_id(assignment_id)
        if assignment is None:
            raise NotFoundError("Assignment not found.")
        await self._assert_officer_in_department(requester, assignment.department_id)

        if assignment.role == AssignmentRole.OWNER:
            raise ConflictError("Cannot delete the OWNER assignment; reassign ownership via PATCH instead.")

        await self.assignments.delete(assignment)
        await self.db.commit()
