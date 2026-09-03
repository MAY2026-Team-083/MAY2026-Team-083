from datetime import date
from decimal import Decimal
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import CurrentUser
from app.core.exceptions import NotFoundError
from app.db.models.tender import Project, Tender
from app.db.models.department import Department
from app.db.models.user import User
from app.db.enums import ProjectStatus, UserRole
from app.schemas.project import ProjectCreateRequest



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

        project_ids = [p.project_id for p, _, _, _ in rows]
        from app.db.models.complaint import MunicipalWard
        from app.db.models.tender import ProjectMilestone
        wards_by_id = {w.ward_id: w.ward_name for w in (await self.db.scalars(select(MunicipalWard))).all()}

        total_m_by_pid = {}
        completed_m_by_pid = {}
        if project_ids:
            tot_rows = (await self.db.execute(
                select(ProjectMilestone.project_id, func.count(ProjectMilestone.milestone_id))
                .where(ProjectMilestone.project_id.in_(project_ids))
                .group_by(ProjectMilestone.project_id)
            )).all()
            total_m_by_pid = {p_id: count for p_id, count in tot_rows}

            comp_rows = (await self.db.execute(
                select(ProjectMilestone.project_id, func.count(ProjectMilestone.milestone_id))
                .where(ProjectMilestone.project_id.in_(project_ids), ProjectMilestone.is_completed == True)
                .group_by(ProjectMilestone.project_id)
            )).all()
            completed_m_by_pid = {p_id: count for p_id, count in comp_rows}

        from datetime import date
        now_date = date.today()

        result = []
        for p, dept, user_rec, tender_rec in rows:
            ward_name = wards_by_id.get(p.ward_id, "N/A") if p.ward_id else "N/A"
            total_m = total_m_by_pid.get(p.project_id, 0)
            completed_m = completed_m_by_pid.get(p.project_id, 0)

            days_rem = 0
            if p.target_completion:
                days_rem = max(0, (p.target_completion - now_date).days)

            result.append(
                {
                    "projectId": p.project_id,
                    "projectName": p.project_name or f"Project #{p.project_id}",
                    "departmentName": dept.department_name if dept else "N/A",
                    "teamName": user_rec.full_name if user_rec and hasattr(user_rec, "full_name") and user_rec.full_name else (user_rec.email if user_rec else "N/A"),
                    "budgetAmount": float(p.budget_amount or 0),
                    "budgetSpent": float(p.budget_spent or 0),
                    "progressPercentage": p.progress_percentage or 0,
                    "completedMilestones": int(completed_m),
                    "totalMilestones": int(total_m),
                    "status": p.status.value if hasattr(p.status, "value") else str(p.status),
                    "priority": "MEDIUM",
                    "currentPhase": p.status.value if hasattr(p.status, "value") else str(p.status),
                    "startDate": p.start_date.strftime("%Y-%m-%d") if p.start_date else "N/A",
                    "targetCompletion": p.target_completion.strftime("%Y-%m-%d") if p.target_completion else "N/A",
                    "daysRemaining": days_rem,
                    "ward": ward_name,
                    "projectManager": p.project_manager or "N/A",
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

        budget_stmt = select(func.sum(Project.budget_amount))
        if department_id:
            budget_stmt = budget_stmt.where(Project.department_id == department_id)
        total_budget_sum = (await self.db.scalar(budget_stmt)) or 0
        total_budget_crores = round(float(total_budget_sum) / 10000000.0, 2)

        return {
            "totalProjects": total_projects,
            "activeExecution": active_execution,
            "plannedPhase": planned_phase,
            "completed": completed,
            "delayedRisks": delayed_risks,
            "totalBudgetPool": total_budget_crores,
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
        from datetime import date
        from app.db.models.complaint import MunicipalWard
        from app.db.models.tender import ProjectMilestone
        now_date = date.today()

        ward_name = "N/A"
        if p.ward_id:
            ward_name = (await self.db.scalar(select(MunicipalWard.ward_name).where(MunicipalWard.ward_id == p.ward_id))) or "N/A"

        total_m = (await self.db.scalar(select(func.count(ProjectMilestone.milestone_id)).where(ProjectMilestone.project_id == p.project_id))) or 0
        completed_m = (await self.db.scalar(select(func.count(ProjectMilestone.milestone_id)).where(ProjectMilestone.project_id == p.project_id, ProjectMilestone.is_completed.is_(True)))) or 0

        days_rem = 0
        if p.target_completion:
            days_rem = max(0, (p.target_completion - now_date).days)

        return {
            "projectId": p.project_id,
            "projectName": p.project_name or f"Project #{p.project_id}",
            "departmentName": dept.department_name if dept else "N/A",
            "teamName": user_rec.full_name if user_rec and hasattr(user_rec, "full_name") and user_rec.full_name else (user_rec.email if user_rec else "N/A"),
            "budgetAmount": float(p.budget_amount or 0),
            "budgetSpent": float(p.budget_spent or 0),
            "progressPercentage": p.progress_percentage or 0,
            "completedMilestones": int(completed_m),
            "totalMilestones": int(total_m),
            "status": p.status.value if hasattr(p.status, "value") else str(p.status),
            "priority": "MEDIUM",
            "currentPhase": p.status.value if hasattr(p.status, "value") else str(p.status),
            "startDate": p.start_date.strftime("%Y-%m-%d") if p.start_date else "N/A",
            "targetCompletion": p.target_completion.strftime("%Y-%m-%d") if p.target_completion else "N/A",
            "daysRemaining": days_rem,
            "ward": ward_name,
            "projectManager": p.project_manager or "N/A",
            "associatedTenderId": f"TND-{p.tender_id}" if p.tender_id else "N/A",
        }

    async def create_project(self, requester: CurrentUser, body: ProjectCreateRequest) -> dict:
        # 1. Validate tender existence
        tender = await self.db.scalar(select(Tender).where(Tender.tender_id == body.tender_id))
        if not tender:
            raise NotFoundError("Tender not found.")

        # 2. Determine department: body.department_id, or tender.department_id, or requester's department if officer
        dept_id = body.department_id or tender.department_id
        if dept_id is None and requester.role == UserRole.DEPARTMENT_OFFICER:
            from app.repositories.user_repo import UserRepository
            officer = await UserRepository(self.db).get_officer(requester.user_id)
            if officer:
                dept_id = officer.department_id

        dept_name = "N/A"
        if dept_id is not None:
            dept = await self.db.scalar(select(Department).where(Department.department_id == dept_id))
            if not dept:
                raise NotFoundError("Department not found.")
            dept_name = dept.department_name

        # 3. Validate execution provider if provided
        ep_id = body.execution_provider_id if body.execution_provider_id is not None else body.execution_team_id
        team_name = "N/A"
        if ep_id is not None:
            from app.db.models.user import ExecutionProvider
            ep = await self.db.scalar(select(ExecutionProvider).where(ExecutionProvider.user_id == ep_id))
            if not ep:
                raise NotFoundError("Execution provider not found.")
            ep_user = await self.db.scalar(select(User).where(User.user_id == ep_id))
            team_name = ep.organization_name or (ep_user.full_name if ep_user else "N/A")

        # 4. Validate ward if provided
        ward_name = "N/A"
        if body.ward_id is not None:
            from app.db.models.complaint import MunicipalWard
            ward = await self.db.scalar(select(MunicipalWard).where(MunicipalWard.ward_id == body.ward_id))
            if not ward:
                raise NotFoundError("Municipal ward not found.")
            ward_name = ward.ward_name

        # 5. Handle dates
        target_date = body.target_completion or body.target_completion_date
        now_date = date.today()
        start_date = body.start_date or now_date

        budget_amt = body.budget_amount if body.budget_amount and body.budget_amount > 0 else float(tender.budget_amount or 0)

        project = Project(
            tender_id=body.tender_id,
            execution_provider_id=ep_id,
            department_id=dept_id,
            ward_id=body.ward_id,
            project_name=body.project_name.strip(),
            project_manager=body.project_manager or (requester.email if hasattr(requester, "email") else "Project Director"),
            budget_amount=Decimal(str(budget_amt)),
            budget_spent=Decimal("0.00"),
            start_date=start_date,
            target_completion=target_date,
            status=body.status or ProjectStatus.NOT_STARTED,
            progress_percentage=0,
        )
        self.db.add(project)
        await self.db.commit()
        await self.db.refresh(project)

        days_rem = max(0, (target_date - now_date).days) if target_date else 0

        return {
            "projectId": project.project_id,
            "projectName": project.project_name,
            "departmentName": dept_name,
            "teamName": team_name,
            "budgetAmount": float(project.budget_amount or 0),
            "budgetSpent": float(project.budget_spent or 0),
            "progressPercentage": project.progress_percentage or 0,
            "completedMilestones": 0,
            "totalMilestones": 0,
            "status": project.status.value if hasattr(project.status, "value") else str(project.status),
            "priority": "MEDIUM",
            "currentPhase": project.status.value if hasattr(project.status, "value") else str(project.status),
            "startDate": project.start_date.strftime("%Y-%m-%d") if project.start_date else "N/A",
            "targetCompletion": project.target_completion.strftime("%Y-%m-%d") if project.target_completion else "N/A",
            "daysRemaining": days_rem,
            "ward": ward_name,
            "projectManager": project.project_manager or "N/A",
            "associatedTenderId": f"TND-{project.tender_id}",
        }