from __future__ import annotations

from datetime import datetime

from sqlalchemy import func, select

from app.core.pagination import PageParams
from app.db.enums import ComplaintStatus
from app.db.models.complaint import Complaint, ComplaintLocation, ComplaintStatusHistory
from app.repositories.base import BaseRepository


class ComplaintFilters:
    def __init__(
        self,
        *,
        status: ComplaintStatus | None = None,
        category_id: int | None = None,
        ward: str | None = None,
        search: str | None = None,
        citizen_id: int | None = None,
        department_id: int | None = None,
        department: str | None = None,
        priority: list[str] | str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        sla_status: str | None = None,
    ) -> None:
        self.status = status
        self.category_id = category_id
        self.ward = ward
        self.search = search
        self.citizen_id = citizen_id
        self.department_id = department_id
        self.department = department
        self.priority = priority
        self.date_from = date_from
        self.date_to = date_to
        self.sla_status = sla_status


class ComplaintRepository(BaseRepository):
    async def get_by_id(self, complaint_id: int) -> Complaint | None:
        return await self.db.scalar(select(Complaint).where(Complaint.complaint_id == complaint_id))

    async def get_by_docket_number(self, docket_number: str) -> Complaint | None:
        return await self.db.scalar(select(Complaint).where(Complaint.docket_number == docket_number))

    def add(self, complaint: Complaint) -> None:
        self.db.add(complaint)

    async def flush(self) -> None:
        await self.db.flush()

    async def commit(self) -> None:
        await self.db.commit()

    def _apply_filters(self, stmt, filters: ComplaintFilters):
        if filters.status is not None:
            stmt = stmt.where(Complaint.status == filters.status)
        if filters.category_id is not None:
            stmt = stmt.where(Complaint.category_id == filters.category_id)
        if filters.citizen_id is not None:
            stmt = stmt.where(Complaint.citizen_id == filters.citizen_id)
        if filters.date_from is not None:
            stmt = stmt.where(Complaint.submission_date >= filters.date_from)
        if filters.date_to is not None:
            stmt = stmt.where(Complaint.submission_date <= filters.date_to)
        if filters.ward is not None:
            stmt = stmt.join(ComplaintLocation, ComplaintLocation.complaint_id == Complaint.complaint_id).where(
                ComplaintLocation.ward == filters.ward
            )

        if filters.sla_status == "OVERDUE":
            from app.db.models.policy import SLAPolicy
            from app.core.security import utc_now_naive
            stmt = stmt.outerjoin(SLAPolicy, SLAPolicy.category_id == Complaint.category_id).where(
                Complaint.status.notin_([ComplaintStatus.CLOSED, ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.REJECTED]),
                func.extract("epoch", utc_now_naive() - Complaint.submission_date) / 86400.0 > func.coalesce(SLAPolicy.threshold_days, 3),
            )
        elif filters.sla_status in ("ON_TRACK", "ON_SCHEDULE"):
            from app.db.models.policy import SLAPolicy
            from app.core.security import utc_now_naive
            stmt = stmt.outerjoin(SLAPolicy, SLAPolicy.category_id == Complaint.category_id).where(
                Complaint.status.notin_([ComplaintStatus.CLOSED, ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.REJECTED]),
                func.extract("epoch", utc_now_naive() - Complaint.submission_date) / 86400.0 <= func.coalesce(SLAPolicy.threshold_days, 3),
            )
        elif filters.sla_status == "NEAR_EXPIRATION":
            from app.db.models.policy import SLAPolicy
            from app.core.security import utc_now_naive
            stmt = stmt.outerjoin(SLAPolicy, SLAPolicy.category_id == Complaint.category_id).where(
                Complaint.status.notin_([ComplaintStatus.CLOSED, ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.REJECTED]),
                func.extract("epoch", utc_now_naive() - Complaint.submission_date) / 86400.0 > func.coalesce(SLAPolicy.threshold_days, 3) - 1.0,
                func.extract("epoch", utc_now_naive() - Complaint.submission_date) / 86400.0 <= func.coalesce(SLAPolicy.threshold_days, 3),
            )
        elif filters.sla_status == "COMPLETED":
            stmt = stmt.where(Complaint.status.in_([ComplaintStatus.CLOSED, ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED]))



        if filters.department_id is not None or filters.department or filters.priority:
            from app.db.models.assignment import Assignment
            from app.db.models.department import Department

            stmt = stmt.outerjoin(Assignment, Assignment.complaint_id == Complaint.complaint_id).outerjoin(
                Department, Department.department_id == Assignment.department_id
            )

            if filters.department_id is not None:
                stmt = stmt.where(Assignment.department_id == filters.department_id)

            if filters.department:
                dept_str = str(filters.department).strip()
                if dept_str.isdigit():
                    stmt = stmt.where(Assignment.department_id == int(dept_str))
                else:
                    clean_terms = [t for t in dept_str.replace("BBMP", "").replace("BWSSB", "").replace("BESCOM", "").strip().split() if len(t) > 2]
                    if clean_terms:
                        from sqlalchemy import or_
                        stmt = stmt.where(or_(*[Department.department_name.ilike(f"%{t}%") for t in clean_terms]))
                    else:
                        stmt = stmt.where(Department.department_name.ilike(f"%{dept_str}%"))

            if filters.priority:
                priorities = filters.priority if isinstance(filters.priority, list) else [p.strip() for p in str(filters.priority).split(",") if p.strip()]
                if priorities:
                    stmt = stmt.where(Assignment.priority.in_(priorities))

        if filters.search:
            from app.db.models.complaint import ComplaintCategory
            from app.db.models.user import User
            term = f"%{filters.search.strip()}%"
            stmt = (
                stmt.outerjoin(ComplaintLocation, ComplaintLocation.complaint_id == Complaint.complaint_id)
                .outerjoin(ComplaintCategory, ComplaintCategory.category_id == Complaint.category_id)
                .outerjoin(User, User.user_id == Complaint.citizen_id)
                .where(
                    (Complaint.docket_number.ilike(term))
                    | (Complaint.title.ilike(term))
                    | (Complaint.description.ilike(term))
                    | (User.full_name.ilike(term))
                    | (ComplaintCategory.category_name.ilike(term))
                    | (ComplaintLocation.address.ilike(term))
                    | (ComplaintLocation.ward.ilike(term))
                )
            )
        return stmt




    async def list(self, params: PageParams, filters: ComplaintFilters) -> tuple[list[Complaint], int]:
        id_base = self._apply_filters(select(Complaint.complaint_id, Complaint.submission_date).distinct(), filters)
        subq = id_base.subquery()
        total = await self.db.scalar(select(func.count(subq.c.complaint_id)))
        if not total:
            return [], 0

        id_stmt = id_base.order_by(Complaint.submission_date.desc(), Complaint.complaint_id.desc()).offset(params.offset).limit(params.limit)
        page_rows = (await self.db.execute(id_stmt)).all()
        page_ids = [row[0] for row in page_rows]

        if not page_ids:
            return [], int(total or 0)

        items_stmt = (
            select(Complaint)
            .where(Complaint.complaint_id.in_(page_ids))
            .order_by(Complaint.submission_date.desc(), Complaint.complaint_id.desc())
        )
        items_result = await self.db.scalars(items_stmt)
        return list(items_result.unique().all()), int(total)




    async def get_location(self, complaint_id: int) -> ComplaintLocation | None:
        return await self.db.scalar(select(ComplaintLocation).where(ComplaintLocation.complaint_id == complaint_id))

    def add_location(self, location: ComplaintLocation) -> None:
        self.db.add(location)

    async def get_history(self, complaint_id: int) -> list[ComplaintStatusHistory]:
        result = await self.db.scalars(
            select(ComplaintStatusHistory)
            .where(ComplaintStatusHistory.complaint_id == complaint_id)
            .order_by(ComplaintStatusHistory.updated_at)
        )
        return list(result.all())

    def add_history_entry(self, entry: ComplaintStatusHistory) -> None:
        self.db.add(entry)
