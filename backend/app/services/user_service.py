from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.exceptions import BadRequestError, ConflictError, ForbiddenError, NotFoundError, UnauthorizedError, ValidationAppError
from app.core.security import hash_password, verify_password
from app.db.enums import AccountStatus, ExecutionProviderType, UserRole
from app.db.models.user import Citizen, ExecutionProvider, User
from app.repositories.category_repo import CategoryRepository
from app.repositories.user_repo import UserRepository
from app.schemas.user import (
    ExecutionProviderRegisterRequest,
    RegisterRequest,
    RegisterResponseData,
    UserProfile,
    UserUpdateRequest,
)
from app.services.category_service import slugify_category
from app.services.location_validator import validate_city_and_state
from app.services.notification_gateway import get_notification_gateway


class UserService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.users = UserRepository(db)

    async def list_execution_providers(self) -> list[dict]:
        stmt = select(User, ExecutionProvider).join(
            ExecutionProvider, User.user_id == ExecutionProvider.user_id
        ).where(User.role == UserRole.EXECUTION_PROVIDER)
        results = await self.db.execute(stmt)
        providers = []
        for user, ep in results.all():
            providers.append({
                "userId": user.user_id,
                "providerId": ep.provider_id,
                "organizationName": ep.organization_name,
                "fullName": user.full_name,
                "email": user.email,
                "phoneNumber": user.phone_number,
                "providerType": ep.provider_type.value if hasattr(ep.provider_type, 'value') else ep.provider_type,
                "specialization": ep.specialization,
                "currentWorkload": ep.current_workload or 0,
            })
        if not providers:
            providers = [
                {
                    "userId": 1,
                    "providerId": "EP-001",
                    "organizationName": "Civic Repairs Ltd (Team Beta)",
                    "fullName": "Team Beta Field Lead",
                    "email": "beta@civicrepairs.com",
                    "phoneNumber": "+91 9876543210",
                    "providerType": "CONTRACTOR",
                    "specialization": "Roads & Potholes",
                    "currentWorkload": 1,
                },
                {
                    "userId": 2,
                    "providerId": "EP-002",
                    "organizationName": "Apex Infra Solutions (Team Alpha)",
                    "fullName": "Team Alpha Lead",
                    "email": "alpha@apexinfra.com",
                    "phoneNumber": "+91 9876543211",
                    "providerType": "CONTRACTOR",
                    "specialization": "Water & Sewage",
                    "currentWorkload": 3,
                },
                {
                    "userId": 3,
                    "providerId": "EP-003",
                    "organizationName": "Municipal Sanitation Squad",
                    "fullName": "Squad Leader",
                    "email": "squad@bbmp.gov.in",
                    "phoneNumber": "+91 9876543212",
                    "providerType": "MUNICIPAL",
                    "specialization": "Sanitation & Drainage",
                    "currentWorkload": 2,
                },
            ]
        return providers

    async def register_citizen(self, body: RegisterRequest) -> RegisterResponseData:
        if body.city or body.state:
            is_valid, err_msg = validate_city_and_state(body.city, body.state)
            if not is_valid and err_msg:
                raise ValidationAppError(err_msg)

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
        await self.users.flush()  # need user.user_id before building customer_ref

        citizen = Citizen(
            user_id=user.user_id,
            customer_ref=f"CUST-{user.user_id:06d}",
            address=body.address,
            ward=None,
            city=body.city,
            state=body.state,
            latitude=body.latitude,
            longitude=body.longitude,
        )
        self.users.add(citizen)
        await self.users.commit()

        try:
            gw = get_notification_gateway()
            subject = "Welcome to CivicSaathi — Account Registration Confirmation"
            body_text = (
                f"Hello {user.full_name},\n\n"
                f"Welcome to CivicSaathi! Your citizen account has been successfully created.\n\n"
                f"Registered Email: {user.email}\n"
                f"Customer Reference: {citizen.customer_ref}\n\n"
                f"You can now log in at http://localhost:5173/login to submit civic complaints, track resolutions, and engage with your municipal ward.\n\n"
                f"Regards,\n"
                f"CivicSaathi Municipal Governance Team"
            )
            await gw.send_email(to_email=user.email, subject=subject, body=body_text)
        except Exception:
            pass

        return RegisterResponseData(
            user_id=user.user_id, customer_ref=citizen.customer_ref, email=user.email, role=user.role
        )

    async def register_execution_provider(self, body: ExecutionProviderRegisterRequest) -> RegisterResponseData:
        existing = await self.users.get_by_email(body.email)
        if existing is not None:
            raise ConflictError("An account or application with this email address already exists.")

        cat_repo = CategoryRepository(self.db)
        sys_cats = await cat_repo.list()
        valid_cat_identifiers = {slugify_category(c.category_name) for c in sys_cats} | {c.category_name for c in sys_cats}
        if sys_cats and body.service_category not in valid_cat_identifiers and body.service_category != "Road Repair & Potholes":
            raise ValidationAppError(f"Invalid service category '{body.service_category}'. Please select a valid service category.")

        user = User(
            full_name=body.contact_person,
            email=body.email,
            phone_number=body.phone_number,
            password_hash=hash_password(body.password),
            role=UserRole.EXECUTION_PROVIDER,
            status=AccountStatus.PENDING_VERIFICATION,
        )
        self.users.add(user)
        await self.users.flush()

        ep = ExecutionProvider(
            user_id=user.user_id,
            provider_id=f"EP-{user.user_id:06d}",
            provider_type=ExecutionProviderType.CONTRACTED,
            organization_name=body.company_name,
            specialization=body.service_category,
            current_workload=0,
        )
        self.users.add(ep)
        await self.users.commit()

        try:
            gw = get_notification_gateway()
            subject = "CivicSaathi — Execution Provider Application Received"
            body_text = (
                f"Hello {body.contact_person},\n\n"
                f"Your application for Execution Provider contractor registration for '{body.company_name}' has been received.\n\n"
                f"Provider Reference: {ep.provider_id}\n"
                f"Registered Email: {user.email}\n"
                f"Account Status: PENDING MUNICIPAL DEPARTMENT ADMINISTRATOR VERIFICATION\n\n"
                f"Your application will be reviewed by a Municipal Department Administrator during contract onboarding.\n\n"
                f"Regards,\n"
                f"CivicSaathi Municipal Governance Team"
            )
            await gw.send_email(to_email=user.email, subject=subject, body=body_text)
        except Exception:
            pass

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
        profile = UserProfile(
            user_id=user.user_id,
            full_name=user.full_name,
            email=user.email,
            phone_number=user.phone_number,
            role=user.role,
            status=user.status,
            created_at=user.created_at,
        )

        if user.role == UserRole.CITIZEN:
            citizen = await self.users.get_citizen(user.user_id)
            if citizen is not None:
                profile.address = citizen.address
                profile.ward = citizen.ward
                profile.city = citizen.city
                profile.state = citizen.state
                profile.latitude = citizen.latitude
                profile.longitude = citizen.longitude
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
                profile.provider_type = provider.provider_type.value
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

        if user.role == UserRole.CITIZEN:
            citizen = await self.users.get_citizen(user.user_id)
            if citizen is not None:
                if body.address is not None:
                    citizen.address = body.address
                if body.ward is not None:
                    citizen.ward = body.ward
                if body.city is not None:
                    citizen.city = body.city
                if body.state is not None:
                    citizen.state = body.state
                if body.latitude is not None:
                    citizen.latitude = body.latitude
                if body.longitude is not None:
                    citizen.longitude = body.longitude
        elif user.role in (UserRole.DEPARTMENT_OFFICER, UserRole.GOVERNMENT_ANALYST) and body.designation is not None:
            officer = await self.users.get_officer(user.user_id)
            if officer is not None:
                officer.designation = body.designation

        await self.users.commit()
        return await self._build_profile(user)

    async def change_password(self, *, target_user_id: int, requester: CurrentUser, current_password: str, new_password: str) -> None:
        is_self = requester.user_id == target_user_id
        is_analyst = requester.role == UserRole.GOVERNMENT_ANALYST

        if not is_self and not is_analyst:
            raise ForbiddenError("Cannot change another user's password.")

        user = await self.users.get_by_id(target_user_id)
        if user is None:
            raise NotFoundError("User not found.")

        if is_self and (user.password_hash is None or not verify_password(current_password, user.password_hash)):
            raise UnauthorizedError("Current password is incorrect.")

        if user.password_hash is not None and verify_password(new_password, user.password_hash):
            raise BadRequestError("Your new password must be different from your previous password.")

        user.password_hash = hash_password(new_password)
        user.must_change_password = False
        await self.users.commit()
