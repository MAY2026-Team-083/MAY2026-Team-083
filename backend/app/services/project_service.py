from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import CurrentUser
from app.db.models.tender import Project, Tender
from app.db.models.department import Department
from app.db.models.user import User
from app.db.enums import ProjectStatus, UserRole



class ProjectService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_projects(
        self,
        requester: CurrentUser,
        status: str | None = None,
        search: str | None = None,
        department_id: int | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[dict], int]:
        if requester.role == UserRole.DEPARTMENT_OFFICER:
            from app.repositories.user_repo import UserRepository
            officer = await UserRepository(self.db).get_officer(requester.user_id)
            if officer:
                department_id = officer.department_id

        stmt = (
            select(Project, Department, User, Tender)
            .outerjoin(Department, Department.department_id == Project.department_id)
            .outerjoin(User, User.user_id == Project.execution_provider_id)
            .outerjoin(Tender, Tender.tender_id == Project.tender_id)
        )

        if status:
            stmt = stmt.where(Project.status == status)
        if department_id:
            stmt = stmt.where(Project.department_id == department_id)
        if search:
            term = f"%{search.strip()}%"
            stmt = stmt.where(
                (Project.project_name.ilike(term))
                | (Department.department_name.ilike(term))
            )

        total_stmt = select(func.count()).select_from(stmt.subquery())
        total = (await self.db.scalar(total_stmt)) or 0

        paged_stmt = (
            stmt.order_by(Project.project_id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        rows = (await self.db.execute(paged_stmt)).all()

        result = []
        for p, dept, user_rec, tender_rec in rows:
            result.append(
                {
                    "projectId": p.project_id,
                    "projectName": p.project_name or f"Project #{p.project_id}",
                    "departmentName": dept.department_name if dept else "N/A",
                    "teamName": user_rec.full_name if user_rec and hasattr(user_rec, "full_name") and user_rec.full_name else (user_rec.email if user_rec else "N/A"),
                    "budgetAmount": 0,
                    "budgetSpent": 0,
                    "progressPercentage": p.progress_percentage or 0,
                    "completedMilestones": 0,
                    "totalMilestones": 0,
                    "status": p.status.value if hasattr(p.status, "value") else str(p.status),
                    "priority": "N/A",
                    "currentPhase": p.status.value if hasattr(p.status, "value") else str(p.status),
                    "startDate": "N/A",
                    "targetCompletion": "N/A",
                    "daysRemaining": 0,
                    "ward": "N/A",
                    "projectManager": "N/A",
                    "associatedTenderId": f"TND-{p.tender_id}" if p.tender_id else "N/A",
                }
            )

        return result, total

    async def get_summary(self, requester: CurrentUser, department_id: int | None = None) -> dict:
        if requester.role == UserRole.DEPARTMENT_OFFICER:
            from app.repositories.user_repo import UserRepository
            officer = await UserRepository(self.db).get_officer(requester.user_id)
            if officer:
                department_id = officer.department_id

        total_stmt = select(func.count(Project.project_id))
        if department_id:
            total_stmt = total_stmt.where(Project.department_id == department_id)
        total_projects = (await self.db.scalar(total_stmt)) or 0

        active_stmt = select(func.count(Project.project_id)).where(Project.status == ProjectStatus.IN_PROGRESS)
        if department_id:
            active_stmt = active_stmt.where(Project.department_id == department_id)
        active_execution = (await self.db.scalar(active_stmt)) or 0

        planned_stmt = select(func.count(Project.project_id)).where(Project.status == ProjectStatus.NOT_STARTED)
        if department_id:
            planned_stmt = planned_stmt.where(Project.department_id == department_id)
        planned_phase = (await self.db.scalar(planned_stmt)) or 0

        completed_stmt = select(func.count(Project.project_id)).where(Project.status == ProjectStatus.COMPLETED)
        if department_id:
            completed_stmt = completed_stmt.where(Project.department_id == department_id)
        completed = (await self.db.scalar(completed_stmt)) or 0

        delayed_stmt = select(func.count(Project.project_id)).where(Project.status == ProjectStatus.ON_HOLD)
        if department_id:
            delayed_stmt = delayed_stmt.where(Project.department_id == department_id)
        delayed_risks = (await self.db.scalar(delayed_stmt)) or 0

        return {
            "totalProjects": total_projects,
            "activeExecution": active_execution,
            "plannedPhase": planned_phase,
            "completed": completed,
            "delayedRisks": delayed_risks,
            "totalBudgetPool": 0.0,
        }


    async def get_project(self, project_id: int, requester: CurrentUser) -> dict:
        stmt = (
            select(Project, Department, User, Tender)
            .outerjoin(Department, Department.department_id == Project.department_id)
            .outerjoin(User, User.user_id == Project.execution_provider_id)
            .outerjoin(Tender, Tender.tender_id == Project.tender_id)
            .where(Project.project_id == project_id)
        )
        row = (await self.db.execute(stmt)).first()
        if not row:
            from app.core.exceptions import NotFoundError
            raise NotFoundError("Project not found.")

        p, dept, user_rec, tender_rec = row
        return {
            "projectId": p.project_id,
            "projectName": p.project_name or f"Project #{p.project_id}",
            "departmentName": dept.department_name if dept else "N/A",
            "teamName": user_rec.full_name if user_rec and hasattr(user_rec, "full_name") and user_rec.full_name else (user_rec.email if user_rec else "N/A"),
            "budgetAmount": 0,
            "budgetSpent": 0,
            "progressPercentage": p.progress_percentage or 0,
            "completedMilestones": 0,
            "totalMilestones": 0,
            "status": p.status.value if hasattr(p.status, "value") else str(p.status),
            "priority": "N/A",
            "currentPhase": p.status.value if hasattr(p.status, "value") else str(p.status),
            "startDate": "N/A",
            "targetCompletion": "N/A",
            "daysRemaining": 0,
            "ward": "N/A",
            "projectManager": "N/A",
            "associatedTenderId": f"TND-{p.tender_id}" if p.tender_id else "N/A",
        }