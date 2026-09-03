from datetime import datetime, timezone
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.exceptions import BadRequestError, ConflictError, ForbiddenError, NotFoundError, UnauthorizedError
from app.core.security import hash_password, verify_password
from app.db.enums import AccountStatus, ExecutionProviderType, UserRole
from app.db.models.user import Citizen, ExecutionProvider, SystemFeedback, User, UserActivityLog
from app.db.models.complaint import Complaint
from app.repositories.user_repo import UserRepository
from app.schemas.user import (
    ChangePasswordRequest,
    ExecutionProviderRegisterRequest,
    QuickStatsResponse,
    RegisterRequest,
    RegisterResponseData,
    RolePermissionItem,
    RolePermissionsResponse,
    SystemFeedbackRequest,
    SystemFeedbackResponse,
    UserActivityLogResponse,
    UserProfile,
    UserUpdateRequest,
)
from app.services.notification_gateway import get_notification_gateway


class UserService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.users = UserRepository(db)

    async def list_execution_providers(self, department_id: int | None = None) -> list[dict]:
        from app.db.models.department import Department
        from app.db.models.work_order import WorkOrder
        from app.db.enums import WorkStatus
        from sqlalchemy import or_, func

        stmt = select(User, ExecutionProvider).join(
            ExecutionProvider, User.user_id == ExecutionProvider.user_id
        ).where(User.role == UserRole.EXECUTION_PROVIDER)

        if department_id:
            stmt = stmt.where(ExecutionProvider.department_id == department_id)


        results = await self.db.execute(stmt)
        depts_by_id = {d.department_id: d.department_name for d in (await self.db.scalars(select(Department))).all()}

        # Compute actual active workload per provider from DB WorkOrders table
        workload_stmt = (
            select(WorkOrder.execution_provider_id, func.count(WorkOrder.work_order_id))
            .where(WorkOrder.work_status.in_([WorkStatus.SCHEDULED, WorkStatus.IN_PROGRESS]))
            .group_by(WorkOrder.execution_provider_id)
        )
        workload_counts = dict((await self.db.execute(workload_stmt)).all())

        raw_rows = results.all()
        providers = []
        for user, ep in raw_rows:
            active_wl = int(workload_counts.get(user.user_id, 0))
            providers.append({
                "userId": user.user_id,
                "providerId": ep.provider_id,
                "organizationName": ep.organization_name,
                "fullName": user.full_name,
                "email": user.email,
                "phoneNumber": user.phone_number,
                "providerType": ep.provider_type.value if hasattr(ep.provider_type, 'value') else str(ep.provider_type),
                "departmentId": ep.department_id,
                "departmentName": depts_by_id.get(ep.department_id) if ep.department_id else None,
                "specialization": ep.specialization,
                "currentWorkload": active_wl,
            })

        min_wl = min([p["currentWorkload"] for p in providers]) if providers else 0
        for p in providers:
            p["isLowestWorkload"] = (p["currentWorkload"] == min_wl)

        return providers


    async def register_citizen(self, body: RegisterRequest) -> RegisterResponseData:
        existing = await self.users.get_by_email(body.email)
        if existing is not None:
            raise ConflictError("Email is already registered.")

        user = User(
            full_name=body.full_name,
            email=body.email,
            phone_number=body.phone_number,
            password_hash=hash_password(body.password),
            role=UserRole.CITIZEN,
        )
        self.users.add(user)
        await self.users.flush()

        citizen = Citizen(
            user_id=user.user_id,
            customer_ref=f"CUST-{user.user_id:06d}",
            address=body.address,
        )
        self.db.add(citizen)
        await self.users.commit()

        return RegisterResponseData(
            user_id=user.user_id, customer_ref=citizen.customer_ref, email=user.email, role=user.role
        )

    async def register_execution_provider(
        self, body: ExecutionProviderRegisterRequest
    ) -> RegisterResponseData:
        existing = await self.users.get_by_email(body.email)
        if existing is not None:
            raise ConflictError("Email is already registered.")

        user = User(
            full_name=body.contact_person,
            email=body.email,
            phone_number=body.phone_number,
            password_hash=hash_password(body.password),
            role=UserRole.EXECUTION_PROVIDER,
            status=AccountStatus.ACTIVE,
        )
        self.users.add(user)
        await self.users.flush()

        p_type = (
            ExecutionProviderType.CONTRACTED
            if (body.service_category or "").upper() != "MUNICIPAL"
            else ExecutionProviderType.IN_HOUSE
        )
        ep = ExecutionProvider(
            user_id=user.user_id,
            provider_id=f"EP-{user.user_id:04d}",
            provider_type=p_type,
            organization_name=body.company_name,
            specialization=body.service_category or "General Infra Maintenance",
            current_workload=0,
        )
        self.db.add(ep)
        await self.users.commit()

        return RegisterResponseData(
            user_id=user.user_id, customer_ref=ep.provider_id, email=user.email, role=user.role
        )

    async def get_profile(self, *, target_user_id: int, requester: CurrentUser) -> UserProfile:
        if requester.user_id != target_user_id and requester.role not in (
            UserRole.DEPARTMENT_OFFICER,
            UserRole.GOVERNMENT_ANALYST,
        ):
            raise ForbiddenError("Cannot view another user's profile.")

        user = await self.users.get_by_id(target_user_id)
        if user is None:
            raise NotFoundError("User not found.")

        return await self._build_profile(user)

    async def _build_profile(self, user: User) -> UserProfile:
        # Last Login semantics: display previous login if set, or current last_login_at
        display_last_login = getattr(user, "previous_login_at", None) or getattr(user, "last_login_at", None)
        profile = UserProfile(
            user_id=user.user_id,
            full_name=user.full_name,
            email=user.email,
            phone_number=user.phone_number,
            role=user.role,
            status=user.status,
            is_verified=getattr(user, "is_verified", False),
            last_login_at=display_last_login,
            previous_login_at=getattr(user, "previous_login_at", None),
            email_notifications=getattr(user, "email_notifications", True),
            push_notifications=getattr(user, "push_notifications", True),
            sla_warnings=getattr(user, "sla_warnings", True),
            created_at=user.created_at,
        )

        if user.role == UserRole.CITIZEN:
            citizen = await self.users.get_citizen(user.user_id)
            if citizen is not None:
                profile.address = citizen.address
                profile.customer_ref = citizen.customer_ref
        elif user.role == UserRole.DEPARTMENT_OFFICER:
            officer = await self.users.get_officer(user.user_id)
            if officer is not None:
                profile.employee_id = officer.employee_id
                profile.designation = officer.designation
                profile.department_id = officer.department_id
        elif user.role == UserRole.GOVERNMENT_ANALYST:
            analyst = await self.users.get_analyst(user.user_id)
            if analyst is not None:
                profile.employee_id = analyst.employee_id
                profile.jurisdiction = analyst.jurisdiction
        elif user.role == UserRole.EXECUTION_PROVIDER:
            provider = await self.users.get_provider(user.user_id)
            if provider is not None:
                profile.provider_id = provider.provider_id
                profile.provider_type = provider.provider_type.value if hasattr(provider.provider_type, 'value') else str(provider.provider_type)
                profile.organization_name = provider.organization_name
                profile.specialization = provider.specialization

        return profile

    async def update_profile(
        self, *, target_user_id: int, requester: CurrentUser, body: UserUpdateRequest
    ) -> UserProfile:
        is_self = requester.user_id == target_user_id
        is_analyst = requester.role == UserRole.GOVERNMENT_ANALYST

        if body.status is not None and not is_analyst:
            raise ForbiddenError("Only a government analyst may change account status.")
        if not is_self and not is_analyst:
            raise ForbiddenError("Cannot edit another user's profile.")

        user = await self.users.get_by_id(target_user_id)
        if user is None:
            raise NotFoundError("User not found.")

        if body.full_name is not None:
            user.full_name = body.full_name
        if body.phone_number is not None:
            user.phone_number = body.phone_number
        if body.status is not None:
            user.status = body.status
        if body.email_notifications is not None and hasattr(user, "email_notifications"):
            user.email_notifications = body.email_notifications
        if body.push_notifications is not None and hasattr(user, "push_notifications"):
            user.push_notifications = body.push_notifications
        if body.sla_warnings is not None and hasattr(user, "sla_warnings"):
            user.sla_warnings = body.sla_warnings

        if user.role == UserRole.CITIZEN:
            citizen = await self.users.get_citizen(user.user_id)
            if citizen is not None:
                if body.address is not None:
                    citizen.address = body.address
        elif user.role in (UserRole.DEPARTMENT_OFFICER, UserRole.GOVERNMENT_ANALYST) and body.designation is not None:
            officer = await self.users.get_officer(user.user_id)
            if officer is not None:
                officer.designation = body.designation

        # Log profile update activity
        activity = UserActivityLog(
            user_id=user.user_id,
            action="PROFILE_UPDATED",
            details="User profile details were updated",
        )
        self.db.add(activity)

        await self.users.commit()
        return await self._build_profile(user)

    async def get_user_stats(self, user_id: int) -> QuickStatsResponse:
        # Dynamic calculation based on actual user complaints from DB
        stmt = select(Complaint).where(Complaint.citizen_id == user_id)
        res = await self.db.execute(stmt)
        complaints = res.scalars().all()

        submitted = len(complaints)
        resolved = 0
        pending = 0
        total_days = 0.0

        for c in complaints:
            s = c.status.value.upper() if hasattr(c.status, 'value') else str(c.status).upper()
            if s in ("RESOLVED", "CLOSED"):
                resolved += 1
                if c.created_at and c.resolution_date:
                    delta = (c.resolution_date - c.created_at).total_seconds() / 86400.0
                    total_days += max(0.1, delta)
            elif s not in ("REJECTED",):
                pending += 1

        avg_days = f"{total_days / resolved:.1f}d" if (resolved > 0 and total_days > 0) else "N/A"
        return QuickStatsResponse(
            submitted=submitted,
            resolved=resolved,
            pending=pending,
            avg_days=avg_days,
        )

    async def get_user_activity(self, user_id: int) -> list[UserActivityLogResponse]:
        stmt = select(UserActivityLog).where(UserActivityLog.user_id == user_id).order_by(UserActivityLog.created_at.desc()).limit(20)
        res = await self.db.execute(stmt)
        logs = res.scalars().all()

        if not logs:
            user = await self.users.get_by_id(user_id)
            if user is not None:
                return [
                    UserActivityLogResponse(
                        log_id=1,
                        action="ACCOUNT_CREATED",
                        details="CivicSaathi account registered and verified",
                        created_at=user.created_at,
                    )
                ]
            return []

        return [
            UserActivityLogResponse(
                log_id=l.log_id,
                action=l.action,
                details=l.details,
                created_at=l.created_at,
            )
            for l in logs
        ]

    async def create_feedback(self, user_id: int, body: SystemFeedbackRequest) -> SystemFeedbackResponse:
        feedback = SystemFeedback(
            user_id=user_id,
            category=body.category,
            message=body.message,
        )
        self.db.add(feedback)
        await self.db.flush()

        activity = UserActivityLog(
            user_id=user_id,
            action="FEEDBACK_SUBMITTED",
            details=f"Submitted feedback under category: {body.category}",
        )
        self.db.add(activity)
        await self.db.commit()

        return SystemFeedbackResponse(
            feedback_id=feedback.feedback_id,
            category=feedback.category,
            message=feedback.message,
            created_at=feedback.created_at,
        )

    async def get_user_permissions(self, user_id: int) -> RolePermissionsResponse:
        user = await self.users.get_by_id(user_id)
        if user is None:
            raise NotFoundError("User not found.")

        role = user.role
        role_name = role.value if hasattr(role, 'value') else str(role)

        if role == UserRole.CITIZEN:
            perms = [
                RolePermissionItem(permission_id="p1", name="Submit Complaints", description="File new municipal complaints with media evidence", granted=True),
                RolePermissionItem(permission_id="p2", name="Track Complaint Status", description="View real-time resolution timeline & ward updates", granted=True),
                RolePermissionItem(permission_id="p3", name="Submit Governance Feedback", description="Provide rating & accuracy feedback on resolved complaints", granted=True),
                RolePermissionItem(permission_id="p4", name="View Notifications", description="Receive SLA escalation alerts and ward announcements", granted=True),
                RolePermissionItem(permission_id="p5", name="Department Assignment", description="Assign complaints directly to municipal departments", granted=False),
            ]
        elif role == UserRole.DEPARTMENT_OFFICER:
            perms = [
                RolePermissionItem(permission_id="p1", name="View Assigned Ward Complaints", description="Inspect complaints within assigned municipal ward", granted=True),
                RolePermissionItem(permission_id="p2", name="Update Complaint Status", description="Progress complaints through resolution lifecycle", granted=True),
                RolePermissionItem(permission_id="p3", name="Assign Contractors", description="Issue work orders to execution providers", granted=True),
                RolePermissionItem(permission_id="p4", name="SLA Escalation Alerts", description="Receive 4-hour critical SLA warnings", granted=True),
            ]
        elif role == UserRole.EXECUTION_PROVIDER:
            perms = [
                RolePermissionItem(permission_id="p1", name="View Work Orders", description="Inspect assigned infrastructure repair jobs", granted=True),
                RolePermissionItem(permission_id="p2", name="Update Work Order Status", description="Report progress on field repairs", granted=True),
                RolePermissionItem(permission_id="p3", name="Submit Completion Evidence", description="Upload geo-tagged completion photos", granted=True),
            ]
        else:
            perms = [
                RolePermissionItem(permission_id="p1", name="View Analytics Dashboard", description="Inspect city-wide SLA & resolution metrics", granted=True),
                RolePermissionItem(permission_id="p2", name="Export Governance Reports", description="Generate PDF/Excel analytical reports", granted=True),
                RolePermissionItem(permission_id="p3", name="Manage Account Statuses", description="Update user status and administrative roles", granted=True),
            ]

        return RolePermissionsResponse(
            role=role,
            role_name=role_name,
            permissions=perms,
        )

    async def change_password(
        self, *, target_user_id: int, requester: CurrentUser, body: ChangePasswordRequest
    ) -> None:
        if requester.user_id != target_user_id and requester.role != UserRole.GOVERNMENT_ANALYST:
            raise ForbiddenError("Cannot change password for another user.")

        user = await self.users.get_by_id(target_user_id)
        if user is None:
            raise NotFoundError("User not found.")

        if user.password_hash is not None and not verify_password(body.current_password, user.password_hash):
            raise BadRequestError("Current password is incorrect.")

        if user.password_hash is not None and verify_password(body.new_password, user.password_hash):
            raise BadRequestError("New password must be different from your current password.")

        user.password_hash = hash_password(body.new_password)
        user.must_change_password = False
        await self.db.commit()
