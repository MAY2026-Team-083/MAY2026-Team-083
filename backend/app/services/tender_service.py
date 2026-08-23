from datetime import datetime
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import CurrentUser
from app.db.models.tender import Tender, Project
from app.db.models.department import Department
from app.db.enums import TenderStatus
from app.core.security import utc_now_naive


class TenderService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_tenders(
        self,
        requester: CurrentUser,
        status: str | None = None,
        search: str | None = None,
        department_id: int | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[dict], int]:
        role_str = requester.role.value if hasattr(requester.role, "value") else str(requester.role)
        if role_str == "DEPARTMENT_OFFICER":
            from app.repositories.user_repo import UserRepository
            officer = await UserRepository(self.db).get_officer(requester.user_id)
            if officer:
                department_id = officer.department_id

        stmt = select(Tender)
        if department_id:
            stmt = stmt.join(Project, Project.tender_id == Tender.tender_id).where(Project.department_id == department_id)

        if status:
            stmt = stmt.where(Tender.status == status)
        if search:
            term = f"%{search.strip()}%"
            stmt = stmt.where(Tender.title.ilike(term))

        total_stmt = select(func.count()).select_from(stmt.subquery())
        total = (await self.db.scalar(total_stmt)) or 0

        paged_stmt = (
            stmt.order_by(Tender.tender_id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        rows = (await self.db.scalars(paged_stmt)).all()

        now = utc_now_naive()
        result = []
        for t in rows:
            days_rem = 0
            if t.closing_date:
                diff = (t.closing_date - now).days
                days_rem = max(0, diff)

            dept_name = "N/A"
            proj_stmt = (
                select(Department.department_name)
                .join(Project, Project.department_id == Department.department_id)
                .where(Project.tender_id == t.tender_id)
            )
            found_dept = await self.db.scalar(proj_stmt)
            if found_dept:
                dept_name = found_dept

            result.append(
                {
                    "tenderId": t.tender_id,
                    "title": t.title or f"Tender Notice #{t.tender_id}",
                    "departmentName": dept_name,
                    "budgetAmount": 0,
                    "status": t.status.value if hasattr(t.status, "value") else str(t.status),
                    "closingDate": t.closing_date.strftime("%Y-%m-%d") if t.closing_date else "N/A",
                    "daysRemaining": days_rem,
                    "biddersCount": 0,
                    "category": "N/A",
                    "ward": "N/A",
                }
            )
        return result, total

    async def get_summary(self, requester: CurrentUser, department_id: int | None = None) -> dict:
        role_str = requester.role.value if hasattr(requester.role, "value") else str(requester.role)
        if role_str == "DEPARTMENT_OFFICER":
            from app.repositories.user_repo import UserRepository
            officer = await UserRepository(self.db).get_officer(requester.user_id)
            if officer:
                department_id = officer.department_id

        stmt_total = select(func.count(Tender.tender_id))
        if department_id:
            stmt_total = stmt_total.join(Project, Project.tender_id == Tender.tender_id).where(Project.department_id == department_id)
        total = (await self.db.scalar(stmt_total)) or 0

        stmt_open = select(func.count(Tender.tender_id)).where(Tender.status == TenderStatus.PUBLISHED)
        if department_id:
            stmt_open = stmt_open.join(Project, Project.tender_id == Tender.tender_id).where(Project.department_id == department_id)
        open_bids = (await self.db.scalar(stmt_open)) or 0

        stmt_eval = select(func.count(Tender.tender_id)).where(Tender.status == TenderStatus.CLOSED)
        if department_id:
            stmt_eval = stmt_eval.join(Project, Project.tender_id == Tender.tender_id).where(Project.department_id == department_id)
        evaluating = (await self.db.scalar(stmt_eval)) or 0

        stmt_awarded = select(func.count(Tender.tender_id)).where(Tender.status == TenderStatus.AWARDED)
        if department_id:
            stmt_awarded = stmt_awarded.join(Project, Project.tender_id == Tender.tender_id).where(Project.department_id == department_id)
        awarded = (await self.db.scalar(stmt_awarded)) or 0

        return {
            "activeNotices": total,
            "openBids": open_bids,
            "underEvaluation": evaluating,
            "awarded": awarded,
            "totalBudgetCrores": 0.0,
            "avgBidsPerTender": 0,
        }

    async def get_tender(self, tender_id: int, requester: CurrentUser) -> dict:
        t = await self.db.scalar(select(Tender).where(Tender.tender_id == tender_id))
        if not t:
            from app.core.exceptions import NotFoundError
            raise NotFoundError("Tender not found.")

        now = utc_now_naive()
        days_rem = 0
        if t.closing_date:
            diff = (t.closing_date - now).days
            days_rem = max(0, diff)

        dept_name = "N/A"
        proj_stmt = (
            select(Department.department_name)
            .join(Project, Project.department_id == Department.department_id)
            .where(Project.tender_id == t.tender_id)
        )
        found_dept = await self.db.scalar(proj_stmt)
        if found_dept:
            dept_name = found_dept

        return {
            "tenderId": t.tender_id,
            "title": t.title or f"Tender Notice #{t.tender_id}",
            "departmentName": dept_name,
            "budgetAmount": 0,
            "status": t.status.value if hasattr(t.status, "value") else str(t.status),
            "closingDate": t.closing_date.strftime("%Y-%m-%d") if t.closing_date else "N/A",
            "daysRemaining": days_rem,
            "biddersCount": 0,
            "category": "N/A",
            "ward": "N/A",
        }