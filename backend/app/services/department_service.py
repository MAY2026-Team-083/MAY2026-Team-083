from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.cache import invalidate_prefix, reference_data_cache
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError
from app.core.pagination import PageParams
from app.core.security import hash_password
from app.db.enums import AccountStatus, UserRole
from app.db.models.department import Department
from app.db.models.user import DepartmentOfficer, User
from app.repositories.department_repo import DepartmentRepository
from app.repositories.user_repo import UserRepository
from app.schemas.department import (
    DepartmentCreateRequest,
    DepartmentResponse,
    DepartmentUpdateRequest,
    OfficerCreateRequest,
    OfficerCreateResponseData,
    OfficerSummary,
)

_CACHE_PREFIX = "departments"


def _to_response(department: Department) -> DepartmentResponse:
    return DepartmentResponse(
        department_id=department.department_id,
        department_name=department.department_name,
        description=department.description,
        email=department.email,
        contact_number=department.contact_number,
    )


class DepartmentService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.departments = DepartmentRepository(db)
        self.users = UserRepository(db)

    async def create(self, body: DepartmentCreateRequest) -> DepartmentResponse:
        department = Department(
            department_name=body.department_name,
            description=body.description,
            email=body.email,
            contact_number=body.contact_number,
        )
        self.departments.add(department)
        await self.db.commit()
        invalidate_prefix(reference_data_cache, _CACHE_PREFIX)
        return _to_response(department)

    async def list(self, params: PageParams) -> tuple[list[DepartmentResponse], int]:
        cache_key = f"{_CACHE_PREFIX}:list:{params.page}:{params.page_size}"
        if cache_key in reference_data_cache:
            return reference_data_cache[cache_key]

        departments, total = await self.departments.list(params)
        result = ([_to_response(d) for d in departments], total)
        reference_data_cache[cache_key] = result
        return result

    async def get(self, department_id: int) -> DepartmentResponse:
        cache_key = f"{_CACHE_PREFIX}:get:{department_id}"
        if cache_key in reference_data_cache:
            return reference_data_cache[cache_key]

        department = await self.departments.get_by_id(department_id)
        if department is None:
            raise NotFoundError("Department not found.")
        result = _to_response(department)
        reference_data_cache[cache_key] = result
        return result

    async def update(self, department_id: int, body: DepartmentUpdateRequest) -> DepartmentResponse:
        department = await self.departments.get_by_id(department_id)
        if department is None:
            raise NotFoundError("Department not found.")

        if body.department_name is not None:
            department.department_name = body.department_name
        if body.description is not None:
            department.description = body.description
        if body.email is not None:
            department.email = body.email
        if body.contact_number is not None:
            department.contact_number = body.contact_number

        await self.db.commit()
        invalidate_prefix(reference_data_cache, _CACHE_PREFIX)
        return _to_response(department)

    async def add_officer(self, department_id: int, body: OfficerCreateRequest) -> OfficerCreateResponseData:
        department = await self.departments.get_by_id(department_id)
        if department is None:
            raise NotFoundError("Department not found.")

        if await self.users.get_by_email(body.email) is not None:
            raise ConflictError("Email is already registered.")

        user = User(
            full_name=body.full_name,
            email=body.email,
            phone_number=body.phone_number,
            password_hash=hash_password(body.temporary_password),
            role=UserRole.DEPARTMENT_OFFICER,
            must_change_password=True,
        )
        self.users.add(user)
        await self.users.flush()

        officer = DepartmentOfficer(
            user_id=user.user_id,
            employee_id=body.employee_id,
            designation=body.designation,
            department_id=department_id,
        )
        self.users.add(officer)
        await self.db.commit()

        return OfficerCreateResponseData(
            user_id=user.user_id, employee_id=officer.employee_id, department_id=department_id, email=user.email
        )

    async def list_officers(self, department_id: int, requester: CurrentUser) -> list[OfficerSummary]:
        if requester.role == UserRole.DEPARTMENT_OFFICER:
            requester_officer = await self.users.get_officer(requester.user_id)
            if requester_officer is None or requester_officer.department_id != department_id:
                raise ForbiddenError("Cannot view another department's roster.")

        officers = await self.users.get_officers_by_department(department_id)
        return [
            OfficerSummary(
                user_id=o.user_id,
                full_name=o.user.full_name if o.user else None,
                employee_id=o.employee_id,
                designation=o.designation,
            )
            for o in officers
        ]

    async def remove_officer(self, department_id: int, user_id: int) -> None:
        officer = await self.users.get_officer(user_id)
        if officer is None or officer.department_id != department_id:
            raise NotFoundError("Officer not found in this department.")

        user = await self.users.get_by_id(user_id)
        if user is not None:
            # AccountStatus has no DEACTIVATED member (see
            # misc/gaps/assumption_tobe_takecared.md) — INACTIVE is the
            # closest real enum value to the documented "DEACTIVATED" state.
            await self.users.set_status(user, AccountStatus.INACTIVE)
        await self.db.commit()
