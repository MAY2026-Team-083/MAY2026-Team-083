from datetime import datetime, timedelta
from decimal import Decimal
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import CurrentUser
from app.core.exceptions import NotFoundError
from app.core.security import utc_now_naive
from app.db.enums import TenderStatus, UserRole
from app.db.models.department import Department
from app.db.models.tender import Project, Tender
from app.schemas.tender import TenderCreateRequest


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

        tender_ids = [t.tender_id for t in rows]
        depts_by_id = {d.department_id: d.department_name for d in (await self.db.scalars(select(Department))).all()}

        proj_depts = {}
        if tender_ids:
            proj_rows = (await self.db.execute(
                select(Project.tender_id, Department.department_name)
                .join(Department, Department.department_id == Project.department_id)
                .where(Project.tender_id.in_(tender_ids))
            )).all()
            proj_depts = {t_id: d_name for t_id, d_name in proj_rows}

        bid_counts = {}
        if tender_ids:
            from app.db.models.tender import TenderBid
            bid_rows = (await self.db.execute(
                select(TenderBid.tender_id, func.count(TenderBid.bid_id))
                .where(TenderBid.tender_id.in_(tender_ids))
                .group_by(TenderBid.tender_id)
            )).all()
            bid_counts = {t_id: count for t_id, count in bid_rows}

        now = utc_now_naive()
        result = []
        for t in rows:
            days_rem = 0
            if t.closing_date:
                diff = (t.closing_date - now).days
                days_rem = max(0, diff)

            dept_name = "N/A"
            if t.department_id and t.department_id in depts_by_id:
                dept_name = depts_by_id[t.department_id]
            elif t.tender_id in proj_depts:
                dept_name = proj_depts[t.tender_id]

            bids_count = bid_counts.get(t.tender_id, 0)

            result.append(
                {
                    "tenderId": t.tender_id,
                    "title": t.title or f"Tender Notice #{t.tender_id}",
                    "departmentName": dept_name,
                    "budgetAmount": float(t.budget_amount or 0),
                    "status": t.status.value if hasattr(t.status, "value") else str(t.status),
                    "closingDate": t.closing_date.strftime("%Y-%m-%d") if t.closing_date else "N/A",
                    "daysRemaining": days_rem,
                    "biddersCount": int(bids_count),
                    "category": t.category or "N/A",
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
            stmt_total = stmt_total.where((Tender.department_id == department_id) | (Tender.tender_id.in_(select(Project.tender_id).where(Project.department_id == department_id))))
        total = (await self.db.scalar(stmt_total)) or 0

        stmt_open = select(func.count(Tender.tender_id)).where(Tender.status == TenderStatus.PUBLISHED)
        if department_id:
            stmt_open = stmt_open.where((Tender.department_id == department_id) | (Tender.tender_id.in_(select(Project.tender_id).where(Project.department_id == department_id))))
        open_bids = (await self.db.scalar(stmt_open)) or 0

        stmt_eval = select(func.count(Tender.tender_id)).where(Tender.status == TenderStatus.CLOSED)
        if department_id:
            stmt_eval = stmt_eval.where((Tender.department_id == department_id) | (Tender.tender_id.in_(select(Project.tender_id).where(Project.department_id == department_id))))
        evaluating = (await self.db.scalar(stmt_eval)) or 0

        stmt_awarded = select(func.count(Tender.tender_id)).where(Tender.status == TenderStatus.AWARDED)
        if department_id:
            stmt_awarded = stmt_awarded.where((Tender.department_id == department_id) | (Tender.tender_id.in_(select(Project.tender_id).where(Project.department_id == department_id))))
        awarded = (await self.db.scalar(stmt_awarded)) or 0

        stmt_budget = select(func.sum(Tender.budget_amount))
        if department_id:
            stmt_budget = stmt_budget.where((Tender.department_id == department_id) | (Tender.tender_id.in_(select(Project.tender_id).where(Project.department_id == department_id))))
        total_budget_sum = (await self.db.scalar(stmt_budget)) or 0
        total_budget_crores = round(float(total_budget_sum) / 10000000.0, 2)

        from app.db.models.tender import TenderBid
        stmt_bids = select(func.count(TenderBid.bid_id))
        if department_id:
            stmt_bids = stmt_bids.join(Tender, Tender.tender_id == TenderBid.tender_id).where(
                (Tender.department_id == department_id) | (Tender.tender_id.in_(select(Project.tender_id).where(Project.department_id == department_id)))
            )
        total_bids = (await self.db.scalar(stmt_bids)) or 0
        avg_bids = round(float(total_bids) / float(total), 1) if total > 0 else 0.0

        return {
            "activeNotices": total,
            "openBids": open_bids,
            "underEvaluation": evaluating,
            "awarded": awarded,
            "totalBudgetCrores": total_budget_crores,
            "avgBidsPerTender": avg_bids,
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
        if t.department_id:
            dept_name = (await self.db.scalar(select(Department.department_name).where(Department.department_id == t.department_id))) or "N/A"
        else:
            proj_stmt = (
                select(Department.department_name)
                .join(Project, Project.department_id == Department.department_id)
                .where(Project.tender_id == t.tender_id)
            )
            found_dept = await self.db.scalar(proj_stmt)
            if found_dept:
                dept_name = found_dept

        from app.db.models.tender import TenderBid
        bids_count = (await self.db.scalar(select(func.count(TenderBid.bid_id)).where(TenderBid.tender_id == t.tender_id))) or 0

        return {
            "tenderId": t.tender_id,
            "title": t.title or f"Tender Notice #{t.tender_id}",
            "departmentName": dept_name,
            "budgetAmount": float(t.budget_amount or 0),
            "status": t.status.value if hasattr(t.status, "value") else str(t.status),
            "closingDate": t.closing_date.strftime("%Y-%m-%d") if t.closing_date else "N/A",
            "daysRemaining": days_rem,
            "biddersCount": int(bids_count),
            "category": t.category or "N/A",
            "ward": "N/A",
        }

    async def create_tender(self, requester: CurrentUser, body: TenderCreateRequest) -> dict:
        dept_name = "N/A"
        if body.department_id is not None:
            dept = await self.db.scalar(select(Department).where(Department.department_id == body.department_id))
            if not dept:
                raise NotFoundError("Department not found.")
            dept_name = dept.department_name

        created_by_user_id = requester.user_id
        from app.db.models.user import GovernmentAnalyst
        analyst_record = await self.db.scalar(select(GovernmentAnalyst).where(GovernmentAnalyst.user_id == created_by_user_id))
        if not analyst_record:
            first_analyst = await self.db.scalar(select(GovernmentAnalyst))
            if first_analyst:
                created_by_user_id = first_analyst.user_id

        now = utc_now_naive()
        pub_date = body.publish_date or now
        closing_date = body.closing_date or (pub_date + timedelta(days=30))

        tender = Tender(
            created_by=created_by_user_id,
            title=body.title.strip(),
            category=body.category or "General Infrastructure",
            department_id=body.department_id,
            budget_amount=Decimal(str(body.budget_amount or 0)),
            status=body.status or TenderStatus.PUBLISHED,
            publish_date=pub_date,
            closing_date=closing_date,
        )
        self.db.add(tender)
        await self.db.commit()
        await self.db.refresh(tender)

        days_rem = max(0, (closing_date - now).days) if closing_date else 0

        return {
            "tenderId": tender.tender_id,
            "title": tender.title,
            "departmentName": dept_name,
            "budgetAmount": float(tender.budget_amount or 0),
            "status": tender.status.value if hasattr(tender.status, "value") else str(tender.status),
            "closingDate": tender.closing_date.strftime("%Y-%m-%d") if tender.closing_date else "N/A",
            "daysRemaining": days_rem,
            "biddersCount": 0,
            "category": tender.category or "N/A",
            "ward": "N/A",
        }