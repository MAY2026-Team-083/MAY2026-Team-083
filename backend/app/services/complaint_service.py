from datetime import datetime

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams
from app.core.exceptions import BadRequestError, ConflictError, ForbiddenError, NotFoundError
from app.db.enums import AssignmentRole, ComplaintStatus, UserRole
from app.db.models.complaint import Complaint, ComplaintLocation, ComplaintStatusHistory
from app.repositories.category_repo import CategoryRepository, IssueTypeRepository
from app.repositories.complaint_repo import ComplaintFilters, ComplaintRepository
from app.schemas.complaint import (
    ComplaintConfirmRequest,
    ComplaintCreateRequest,
    ComplaintReopenRequest,
    ComplaintResponse,
    ComplaintStatusHistoryItem,
    ComplaintUpdateRequest,
)
from app.schemas.location import LocationInput
from app.services import docket
from app.services.ai_suggestions import CategorySuggester, NoOpCategorySuggester
from app.services.state_machine import assert_complaint_transition


def _to_response(complaint: Complaint) -> ComplaintResponse:
    return ComplaintResponse(
        complaint_id=complaint.complaint_id,
        docket_number=complaint.docket_number,
        parent_ticket_number=complaint.parent_ticket_number,
        citizen_id=complaint.citizen_id,
        category_id=complaint.category_id,
        issue_type_id=complaint.issue_type_id,
        ai_recommended_category=complaint.ai_recommended_category,
        ai_category_confidence=complaint.ai_category_confidence,
        title=complaint.title,
        description=complaint.description,
        status=complaint.status,
        submission_date=complaint.submission_date,
        resolution_date=complaint.resolution_date,
    )


def _to_history_item(entry: ComplaintStatusHistory) -> ComplaintStatusHistoryItem:
    return ComplaintStatusHistoryItem(
        history_id=entry.history_id,
        old_status=entry.old_status,
        new_status=entry.new_status,
        remarks=entry.remarks,
        updated_by=entry.updated_by,
        updated_at=entry.updated_at,
    )


class ComplaintService:
    def __init__(self, db: AsyncSession, *, suggester: CategorySuggester | None = None) -> None:
        self.db = db
        self.complaints = ComplaintRepository(db)
        self.categories = CategoryRepository(db)
        self.issue_types = IssueTypeRepository(db)
        self.suggester = suggester or NoOpCategorySuggester()

    async def _assert_can_view(self, complaint: Complaint, requester: CurrentUser) -> None:
        if requester.role == UserRole.CITIZEN:
            if complaint.citizen_id != requester.user_id:
                raise ForbiddenError("Cannot view another citizen's complaint.")
        elif requester.role == UserRole.EXECUTION_PROVIDER:
            if not await self._provider_has_active_work_order(complaint.complaint_id, requester.user_id):
                raise ForbiddenError("No active work order on this complaint.")
        # DEPARTMENT_OFFICER / GOVERNMENT_ANALYST: unrestricted read access.

    async def _provider_has_active_work_order(self, complaint_id: int, provider_user_id: int) -> bool:
        from sqlalchemy import select

        from app.db.models.assignment import Assignment
        from app.db.models.work_order import WorkOrder

        stmt = (
            select(WorkOrder.work_order_id)
            .join(Assignment, Assignment.assignment_id == WorkOrder.assignment_id)
            .where(Assignment.complaint_id == complaint_id, WorkOrder.execution_provider_id == provider_user_id)
            .limit(1)
        )
        return (await self.db.scalar(stmt)) is not None

    async def create_complaint(self, *, citizen_id: int, body: ComplaintCreateRequest) -> ComplaintResponse:
        body.title = body.title.strip()
        body.description = body.description.strip()

        if body.category_id is not None:
            category = await self.categories.get_by_id(body.category_id)
            if category is None:
                raise NotFoundError("Category not found.")

        if body.issue_type_id is None:
            raise BadRequestError("Specific issue type is required.")

        issue_type = await self.issue_types.get_by_id(body.issue_type_id)
        if issue_type is None or not issue_type.is_active:
            raise NotFoundError("Issue type not found or inactive.")
        if body.category_id is not None and issue_type.category_id != body.category_id:
            raise BadRequestError("Selected issue type does not belong to the specified category.")
        if body.category_id is None:
            body.category_id = issue_type.category_id

        category_id, confidence = await self.suggester.suggest(title=body.title, description=body.description)

        complaint = Complaint(
            docket_number="",  # set below once we have a collision-free candidate
            citizen_id=citizen_id,
            category_id=body.category_id,
            issue_type_id=body.issue_type_id,
            ai_recommended_category=category_id,
            ai_category_confidence=confidence,
            title=body.title,
            description=body.description,
            status=ComplaintStatus.SUBMITTED,
        )

        for attempt in range(docket.MAX_GENERATION_ATTEMPTS):
            complaint.docket_number = await docket.next_candidate(self.db, attempt=attempt)
            try:
                async with self.db.begin_nested():
                    self.complaints.add(complaint)
                    await self.complaints.flush()
                break
            except IntegrityError:
                if attempt == docket.MAX_GENERATION_ATTEMPTS - 1:
                    raise ConflictError("Could not generate a unique docket number, please retry.")

        location = ComplaintLocation(
            complaint_id=complaint.complaint_id,
            latitude=body.location.latitude,
            longitude=body.location.longitude,
            address=body.location.address,
            ward=body.location.ward,
            district=body.location.district,
            is_gps_captured=body.location.is_gps_captured,
        )
        self.complaints.add_location(location)

        self.complaints.add_history_entry(
            ComplaintStatusHistory(
                complaint_id=complaint.complaint_id,
                old_status=None,
                new_status=ComplaintStatus.SUBMITTED,
                updated_by=citizen_id,
            )
        )
        await self.complaints.commit()
        resp = _to_response(complaint)
        if complaint.category_id:
            cat = await self.categories.get_by_id(complaint.category_id)
            resp.category = cat.category_name if cat else None
        if complaint.issue_type_id:
            issue = await self.issue_types.get_by_id(complaint.issue_type_id)
            resp.issue_type = issue.issue_name if issue else None
        return resp

    async def get_complaint(self, *, complaint_id: int, requester: CurrentUser) -> ComplaintResponse:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")
        await self._assert_can_view(complaint, requester)
        resp = _to_response(complaint)
        if complaint.category_id:
            cat = await self.categories.get_by_id(complaint.category_id)
            resp.category = cat.category_name if cat else None
        if complaint.issue_type_id:
            issue = await self.issue_types.get_by_id(complaint.issue_type_id)
            resp.issue_type = issue.issue_name if issue else None
        loc = await self.complaints.get_location(complaint.complaint_id)
        if loc:
            resp.location = loc.address
            resp.ward = loc.ward
        return resp

    async def get_complaint_by_docket(self, *, docket_number: str, requester: CurrentUser) -> ComplaintResponse:
        complaint = await self.complaints.get_by_docket_number(docket_number)
        if complaint is None and docket_number.isdigit():
            complaint = await self.complaints.get_by_id(int(docket_number))
        if complaint is None:
            raise NotFoundError("Complaint not found with this docket number.")
        await self._assert_can_view(complaint, requester)
        resp = _to_response(complaint)
        if complaint.category_id:
            cat = await self.categories.get_by_id(complaint.category_id)
            resp.category = cat.category_name if cat else None
        if complaint.issue_type_id:
            issue = await self.issue_types.get_by_id(complaint.issue_type_id)
            resp.issue_type = issue.issue_name if issue else None
        loc = await self.complaints.get_location(complaint.complaint_id)
        if loc:
            resp.location = loc.address
            resp.ward = loc.ward
        return resp

    async def list_complaints(
        self,
        *,
        requester: CurrentUser,
        params: PageParams,
        status: ComplaintStatus | None,
        category_id: int | None,
        ward: str | None,
        citizen_id: int | None,
        department_id: int | None,
        date_from: datetime | None,
        date_to: datetime | None,
    ) -> tuple[list[ComplaintResponse], int]:
        if requester.role == UserRole.CITIZEN:
            citizen_id = requester.user_id
        elif requester.role == UserRole.EXECUTION_PROVIDER:
            raise ForbiddenError("Execution providers use GET /work-orders to see their complaints.")

        filters = ComplaintFilters(
            status=status,
            category_id=category_id,
            ward=ward,
            citizen_id=citizen_id,
            department_id=department_id,
            date_from=date_from,
            date_to=date_to,
        )
        items, total = await self.complaints.list(params, filters)

        cat_list = await self.categories.list()
        categories = {cat.category_id: cat.category_name for cat in cat_list}

        result_items = []
        for c in items:
            loc = await self.complaints.get_location(c.complaint_id)
            resp = _to_response(c)
            resp.category = categories.get(c.category_id) if c.category_id else None
            resp.location = loc.address if loc else None
            resp.ward = loc.ward if loc else None
            result_items.append(resp)

        return result_items, total

    async def update_complaint(
        self, *, complaint_id: int, requester: CurrentUser, body: ComplaintUpdateRequest
    ) -> ComplaintResponse:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")

        is_officer = requester.role in (UserRole.DEPARTMENT_OFFICER, UserRole.ADMIN, UserRole.GOVERNMENT_ANALYST)
        if not is_officer and complaint.citizen_id != requester.user_id:
            raise ForbiddenError("Only the submitting citizen or an officer may edit this complaint.")

        if not is_officer and complaint.status != ComplaintStatus.SUBMITTED:
            raise ConflictError("Citizen may only edit complaint while status is SUBMITTED.")

        # Citizen cannot modify administrative ward assignment
        if not is_officer and body.ward is not None:
            raise ForbiddenError("Citizens are not authorized to assign or modify municipal wards.")

        if body.title is not None:
            complaint.title = body.title
        if body.description is not None:
            complaint.description = body.description
        if body.category_id is not None:
            complaint.category_id = body.category_id

        if body.ward is not None and is_officer:
            loc = await self.complaints.get_location(complaint_id)
            if loc:
                loc.ward = body.ward.strip() if body.ward.strip() else None

        await self.complaints.commit()
        return _to_response(complaint)

    async def get_history(self, *, complaint_id: int, requester: CurrentUser) -> list[ComplaintStatusHistoryItem]:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")
        await self._assert_can_view(complaint, requester)
        entries = await self.complaints.get_history(complaint_id)
        return [_to_history_item(e) for e in entries]

    async def confirm(
        self, *, complaint_id: int, requester: CurrentUser, body: ComplaintConfirmRequest
    ) -> ComplaintResponse:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")

        assert_complaint_transition(complaint.status, ComplaintStatus.CONFIRMED)
        if body.category_id is not None:
            complaint.category_id = body.category_id

        if body.ward is not None:
            loc = await self.complaints.get_location(complaint_id)
            if loc:
                loc.ward = body.ward.strip() if body.ward.strip() else None

        old_status = complaint.status
        complaint.status = ComplaintStatus.CONFIRMED
        self.complaints.add_history_entry(
            ComplaintStatusHistory(
                complaint_id=complaint.complaint_id,
                old_status=old_status,
                new_status=ComplaintStatus.CONFIRMED,
                remarks=body.remarks,
                updated_by=requester.user_id,
            )
        )
        await self.complaints.commit()
        return _to_response(complaint)

    async def reopen(
        self, *, complaint_id: int, requester: CurrentUser, body: ComplaintReopenRequest
    ) -> ComplaintResponse:
        from app.db.models.assignment import Assignment

        original = await self.complaints.get_by_id(complaint_id)
        if original is None:
            raise NotFoundError("Complaint not found.")
        if requester.role == UserRole.CITIZEN and original.citizen_id != requester.user_id:
            raise ForbiddenError("Only the submitting citizen or a department officer may reopen this complaint.")

        assert_complaint_transition(original.status, ComplaintStatus.REOPENED)

        old_status = original.status
        original.status = ComplaintStatus.REOPENED
        self.complaints.add_history_entry(
            ComplaintStatusHistory(
                complaint_id=original.complaint_id,
                old_status=old_status,
                new_status=ComplaintStatus.REOPENED,
                remarks=body.remarks,
                updated_by=requester.user_id,
            )
        )

        # Per the resolved ambiguity: the new complaint inherits the original's
        # OWNER assignment so `ASSIGNED` is never a dangling status with no
        # real Assignment row.
        from sqlalchemy import select

        owner_assignment = await self.db.scalar(
            select(Assignment).where(
                Assignment.complaint_id == original.complaint_id, Assignment.role == AssignmentRole.OWNER
            )
        )

        new_complaint = Complaint(
            docket_number=await docket.next_candidate(self.db),
            parent_ticket_number=original.docket_number,
            citizen_id=original.citizen_id,
            category_id=original.category_id,
            title=original.title,
            description=original.description,
            status=ComplaintStatus.ASSIGNED,
        )
        self.complaints.add(new_complaint)
        await self.complaints.flush()

        original_location = await self.complaints.get_location(original.complaint_id)
        if original_location is not None:
            self.complaints.add_location(
                ComplaintLocation(
                    complaint_id=new_complaint.complaint_id,
                    latitude=original_location.latitude,
                    longitude=original_location.longitude,
                    address=original_location.address,
                    ward=original_location.ward,
                    district=original_location.district,
                    is_gps_captured=original_location.is_gps_captured,
                )
            )

        if owner_assignment is not None:
            self.db.add(
                Assignment(
                    complaint_id=new_complaint.complaint_id,
                    department_id=owner_assignment.department_id,
                    role=AssignmentRole.OWNER,
                    assigned_by=owner_assignment.assigned_by,
                    priority=owner_assignment.priority,
                    severity=owner_assignment.severity,
                )
            )

        self.complaints.add_history_entry(
            ComplaintStatusHistory(
                complaint_id=new_complaint.complaint_id,
                old_status=None,
                new_status=ComplaintStatus.ASSIGNED,
                remarks="Reopened from " + original.docket_number,
                updated_by=requester.user_id,
            )
        )
        await self.complaints.commit()
        return _to_response(new_complaint)

    async def get_location(self, *, complaint_id: int, requester: CurrentUser) -> ComplaintLocation:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")
        await self._assert_can_view(complaint, requester)

        location = await self.complaints.get_location(complaint_id)
        if location is None:
            raise NotFoundError("Location not found.")
        return location

    async def update_location(
        self, *, complaint_id: int, requester: CurrentUser, body: LocationInput
    ) -> ComplaintLocation:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")
        if complaint.citizen_id != requester.user_id:
            raise ForbiddenError("Only the submitting citizen may edit this complaint's location.")
        if complaint.status != ComplaintStatus.SUBMITTED:
            raise ConflictError("Location can only be edited while status is SUBMITTED.")

        location = await self.complaints.get_location(complaint_id)
        if location is None:
            raise NotFoundError("Location not found.")

        location.latitude = body.latitude
        location.longitude = body.longitude
        location.address = body.address
        location.ward = body.ward
        location.district = body.district
        location.is_gps_captured = body.is_gps_captured

        await self.complaints.commit()
        return location
