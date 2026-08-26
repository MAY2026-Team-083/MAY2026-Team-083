from __future__ import annotations

from collections import defaultdict
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams
from app.core.cache import dashboard_cache
from app.core.exceptions import NotFoundError
from app.core.security import utc_now_naive
from app.db.enums import ComplaintStatus, UserRole
from app.db.models.complaint import Complaint
from app.db.models.policy import SLAPolicy
from app.repositories.policy_repo import PolicyRepository
from app.repositories.user_repo import UserRepository
from app.schemas.policy import (
    ChronicComplaintItem,
    OverdueComplaintItem,
    SLAPolicyCreateRequest,
    SLAPolicyResponse,
    SLAPolicyUpdateRequest,
)


def _to_response(policy: SLAPolicy) -> SLAPolicyResponse:
    prio_str = policy.priority.value if hasattr(policy.priority, "value") else (str(policy.priority) if policy.priority else None)
    return SLAPolicyResponse(
        policy_id=policy.policy_id,
        category_id=policy.category_id,
        department_id=getattr(policy, "department_id", None),
        issue_type_id=getattr(policy, "issue_type_id", None),
        priority=prio_str,
        response_target_hours=getattr(policy, "response_target_hours", 24.0),
        resolution_target_hours=getattr(policy, "resolution_target_hours", 72.0),
        escalation_threshold_pct=getattr(policy, "escalation_threshold_pct", 80.0),
        is_business_hours=getattr(policy, "is_business_hours", False),
        is_active=getattr(policy, "is_active", True),
        threshold_days=policy.threshold_days or 3,
        recurrence_count=policy.recurrence_count,
        recurrence_window_days=policy.recurrence_window_days,
        created_by=policy.created_by,
        created_at=policy.created_at,
    )



class EscalationService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.policies = PolicyRepository(db)
        self.users = UserRepository(db)

    async def create(self, *, requester: CurrentUser, body: SLAPolicyCreateRequest) -> SLAPolicyResponse:
        analyst = await self.users.get_analyst(requester.user_id)
        policy = SLAPolicy(
            category_id=body.category_id,
            threshold_days=body.threshold_days,
            recurrence_count=body.recurrence_count,
            recurrence_window_days=body.recurrence_window_days,
            created_by=analyst.user_id if analyst else None,
        )
        self.policies.add(policy)
        await self.policies.commit()
        return _to_response(policy)

    async def get(self, policy_id: int) -> SLAPolicyResponse:
        policy = await self.policies.get_by_id(policy_id)
        if policy is None:
            raise NotFoundError("SLA policy not found.")
        return _to_response(policy)

    async def list(self, params: PageParams, *, category_id: int | None) -> tuple[list[SLAPolicyResponse], int]:
        items, total = await self.policies.list(params, category_id=category_id)
        return [_to_response(p) for p in items], total

    async def update(self, *, policy_id: int, body: SLAPolicyUpdateRequest) -> SLAPolicyResponse:
        policy = await self.policies.get_by_id(policy_id)
        if policy is None:
            raise NotFoundError("SLA policy not found.")

        if body.threshold_days is not None:
            policy.threshold_days = body.threshold_days
        if body.recurrence_count is not None:
            policy.recurrence_count = body.recurrence_count
        if body.recurrence_window_days is not None:
            policy.recurrence_window_days = body.recurrence_window_days

        await self.policies.commit()
        return _to_response(policy)

    async def _department_filter(self, requester: CurrentUser):
        if requester.role != UserRole.DEPARTMENT_OFFICER:
            return None
        officer = await self.users.get_officer(requester.user_id)
        return officer.department_id if officer else None

    async def get_overdue_complaints(
        self, *, policy_id: int, requester: CurrentUser
    ) -> list[OverdueComplaintItem]:
        """Pure read — evaluates SLAPolicy.checkOverdue() against live data,
        computed on demand rather than a stored relationship. Cached briefly
        since it's a multi-row scan; see misc/gaps/assumption_tobe_takecared.md
        for the caching rationale."""
        policy = await self.policies.get_by_id(policy_id)
        if policy is None:
            raise NotFoundError("SLA policy not found.")

        department_id = await self._department_filter(requester)
        cache_key = f"overdue:{policy_id}:{department_id}"
        if cache_key in dashboard_cache:
            return dashboard_cache[cache_key]

        stmt = select(Complaint).where(
            Complaint.category_id == policy.category_id,
            Complaint.status.notin_([ComplaintStatus.CLOSED, ComplaintStatus.REJECTED]),
        )
        if department_id is not None:
            from app.db.models.assignment import Assignment

            stmt = stmt.join(Assignment, Assignment.complaint_id == Complaint.complaint_id).where(
                Assignment.department_id == department_id
            )

        complaints = (await self.db.scalars(stmt)).all()
        now = utc_now_naive()
        result = []
        for c in complaints:
            days_open = (now - c.submission_date).days
            if days_open > policy.threshold_days:
                result.append(
                    OverdueComplaintItem(
                        complaint_id=c.complaint_id,
                        docket_number=c.docket_number,
                        days_open=days_open,
                        threshold_days=policy.threshold_days,
                    )
                )

        dashboard_cache[cache_key] = result
        return result

    async def get_chronic_complaints(self, *, policy_id: int, requester: CurrentUser) -> list[ChronicComplaintItem]:
        """Pure read — evaluates SLAPolicy.checkRecurrence(): complaints in
        this category reopened >= recurrence_count times within
        recurrence_window_days, tracked via parent_ticket_number chains
        (see docs/.../12-escalation-policy-management-apis.md). The actual
        ESCALATION_GENERATED notification fires from a separate scheduled
        job reusing this same evaluation, not from this GET — see
        misc/gaps/assumption_tobe_takecared.md (a GET shouldn't have
        side effects)."""
        policy = await self.policies.get_by_id(policy_id)
        if policy is None:
            raise NotFoundError("SLA policy not found.")

        cache_key = f"chronic:{policy_id}"
        if cache_key in dashboard_cache:
            return dashboard_cache[cache_key]

        now = utc_now_naive()
        window_start = now - timedelta(days=policy.recurrence_window_days)

        complaints = (
            await self.db.scalars(
                select(Complaint).where(
                    Complaint.category_id == policy.category_id, Complaint.submission_date >= window_start
                )
            )
        ).all()

        by_docket = {c.docket_number: c for c in complaints}

        def find_root(docket_number: str, seen: set[str]) -> str:
            if docket_number in seen:
                return docket_number  # cycle guard
            seen.add(docket_number)
            complaint = by_docket.get(docket_number)
            if complaint is None or complaint.parent_ticket_number is None:
                return docket_number
            return find_root(complaint.parent_ticket_number, seen)

        occurrences: dict[str, int] = defaultdict(int)
        for docket_number in by_docket:
            root = find_root(docket_number, set())
            occurrences[root] += 1

        result = [
            ChronicComplaintItem(root_docket_number=root, occurrence_count=count, window_days=policy.recurrence_window_days)
            for root, count in occurrences.items()
            if count >= policy.recurrence_count
        ]

        dashboard_cache[cache_key] = result
        return result
