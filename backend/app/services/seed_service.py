import logging
from typing import Any

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.db.enums import AccountStatus, ExecutionProviderType, UserRole
from app.db.models.complaint import ComplaintCategory
from app.db.models.department import Department
from app.db.models.policy import SLAPolicy
from app.db.models.user import Citizen, DepartmentOfficer, ExecutionProvider, GovernmentAnalyst, User

logger = logging.getLogger(__name__)

DEFAULT_CATEGORIES = [
    {"name": "Roads & Infrastructure"},
    {"name": "Water Supply & Drainage"},
    {"name": "Solid Waste & Sanitation"},
    {"name": "Electricity & Streetlighting"},
    {"name": "Public Parks & Environment"},
]

DEFAULT_DEPARTMENTS = [
    {
        "name": "Roads & Transport Department",
        "description": "Maintains public roads, footpaths, bridges, and traffic hazards.",
        "contact": "+911800112233",
        "email": "roads@civicsaathi.gov.in",
    },
    {
        "name": "Water Supply & Sewerage Board",
        "description": "Manages drinking water supply, pipeline maintenance, and sewage infrastructure.",
        "contact": "+911800112234",
        "email": "water@civicsaathi.gov.in",
    },
    {
        "name": "Solid Waste Management Department",
        "description": "Handles garbage collection, street cleaning, and waste disposal.",
        "contact": "+911800112235",
        "email": "waste@civicsaathi.gov.in",
    },
    {
        "name": "Electrical & Energy Department",
        "description": "Maintains street lighting, power distribution grids, and electrical safety.",
        "contact": "+911800112236",
        "email": "electrical@civicsaathi.gov.in",
    },
    {
        "name": "Horticulture & Environment Department",
        "description": "Manages public parks, tree pruning, green belts, and environmental issues.",
        "contact": "+911800112237",
        "email": "parks@civicsaathi.gov.in",
    },
]

DEFAULT_SLA_DAYS = {
    "Solid Waste & Sanitation": 1,
    "Electricity & Streetlighting": 1,
    "Water Supply & Drainage": 2,
    "Roads & Infrastructure": 3,
    "Public Parks & Environment": 5,
}

TEST_ACCOUNTS = [
    {
        "email": "citizen.test@civicsaathi.gov.in",
        "full_name": "Test Citizen",
        "role": UserRole.CITIZEN,
        "phone_number": "+919876543210",
        "extra_type": "citizen",
    },
    {
        "email": "officer.test@civicsaathi.gov.in",
        "full_name": "Test Officer",
        "role": UserRole.DEPARTMENT_OFFICER,
        "phone_number": "+919876543211",
        "extra_type": "officer",
    },
    {
        "email": "provider.test@civicsaathi.gov.in",
        "full_name": "Test Execution Provider Lead",
        "role": UserRole.EXECUTION_PROVIDER,
        "phone_number": "+919876543212",
        "extra_type": "provider",
    },
    {
        "email": "analyst.test@civicsaathi.gov.in",
        "full_name": "Test Governance Analyst",
        "role": UserRole.GOVERNMENT_ANALYST,
        "phone_number": "+919876543213",
        "extra_type": "analyst",
    },
]

DEFAULT_DEVELOPMENT_PASSWORD = "TestPass123!"


class SeedService:
    """Production-quality, idempotent, race-safe development database seeder."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def ensure_development_data(self, *, verbose: bool = True) -> dict[str, Any]:
        """Ensures required reference data and development accounts exist.
        Existing records are left 100% untouched; only missing records are created.
        """
        summary = {
            "departments_created": 0,
            "departments_skipped": 0,
            "categories_created": 0,
            "categories_skipped": 0,
            "sla_policies_created": 0,
            "sla_policies_skipped": 0,
            "users_created": 0,
            "users_skipped": 0,
        }

        if verbose:
            logger.info("Starting development data initialization...")

        dept_map = await self._ensure_departments(summary, verbose=verbose)
        cat_map = await self._ensure_categories(summary, verbose=verbose)
        await self._ensure_sla_policies(cat_map, summary, verbose=verbose)
        await self._ensure_users(dept_map, summary, verbose=verbose)

        if verbose:
            logger.info(
                "Development data initialization completed. "
                "Summary: departments(+%d/✓%d), categories(+%d/✓%d), slas(+%d/✓%d), users(+%d/✓%d)",
                summary["departments_created"],
                summary["departments_skipped"],
                summary["categories_created"],
                summary["categories_skipped"],
                summary["sla_policies_created"],
                summary["sla_policies_skipped"],
                summary["users_created"],
                summary["users_skipped"],
            )

        return summary

    async def _ensure_departments(self, summary: dict[str, Any], *, verbose: bool) -> dict[str, int]:
        dept_map: dict[str, int] = {}
        for dept_data in DEFAULT_DEPARTMENTS:
            name = dept_data["name"]
            stmt = select(Department).where(Department.department_name == name)
            existing = (await self.db.execute(stmt)).scalar_one_or_none()
            if existing is not None:
                dept_map[name] = existing.department_id
                summary["departments_skipped"] += 1
                if verbose:
                    logger.info("  ✓ Existing Department: %s", name)
            else:
                try:
                    new_dept = Department(
                        department_name=name,
                        description=dept_data["description"],
                        contact_number=dept_data["contact"],
                        email=dept_data["email"],
                    )
                    self.db.add(new_dept)
                    await self.db.flush()
                    dept_map[name] = new_dept.department_id
                    summary["departments_created"] += 1
                    if verbose:
                        logger.info("  + Created Department: %s", name)
                except IntegrityError:
                    await self.db.rollback()
                    stmt = select(Department).where(Department.department_name == name)
                    existing = (await self.db.execute(stmt)).scalar_one()
                    dept_map[name] = existing.department_id
                    summary["departments_skipped"] += 1
        await self.db.commit()
        return dept_map

    async def _ensure_categories(self, summary: dict[str, Any], *, verbose: bool) -> dict[str, int]:
        cat_map: dict[str, int] = {}
        for cat_data in DEFAULT_CATEGORIES:
            name = cat_data["name"]
            stmt = select(ComplaintCategory).where(ComplaintCategory.category_name == name)
            existing = (await self.db.execute(stmt)).scalar_one_or_none()
            if existing is not None:
                cat_map[name] = existing.category_id
                summary["categories_skipped"] += 1
                if verbose:
                    logger.info("  ✓ Existing Category: %s", name)
            else:
                try:
                    new_cat = ComplaintCategory(category_name=name)
                    self.db.add(new_cat)
                    await self.db.flush()
                    cat_map[name] = new_cat.category_id
                    summary["categories_created"] += 1
                    if verbose:
                        logger.info("  + Created Category: %s", name)
                except IntegrityError:
                    await self.db.rollback()
                    stmt = select(ComplaintCategory).where(ComplaintCategory.category_name == name)
                    existing = (await self.db.execute(stmt)).scalar_one()
                    cat_map[name] = existing.category_id
                    summary["categories_skipped"] += 1
        await self.db.commit()
        return cat_map

    async def _ensure_sla_policies(self, cat_map: dict[str, int], summary: dict[str, Any], *, verbose: bool) -> None:
        for cat_name, cat_id in cat_map.items():
            stmt = select(SLAPolicy).where(SLAPolicy.category_id == cat_id)
            existing = (await self.db.execute(stmt)).scalar_one_or_none()
            if existing is not None:
                summary["sla_policies_skipped"] += 1
                if verbose:
                    logger.info("  ✓ Existing SLA Policy for '%s': %d days", cat_name, existing.threshold_days)
            else:
                threshold = DEFAULT_SLA_DAYS.get(cat_name, 3)
                try:
                    new_policy = SLAPolicy(
                        category_id=cat_id,
                        threshold_days=threshold,
                        recurrence_count=3,
                        recurrence_window_days=180,
                    )
                    self.db.add(new_policy)
                    await self.db.flush()
                    summary["sla_policies_created"] += 1
                    if verbose:
                        logger.info("  + Created SLA Policy for '%s': %d days", cat_name, threshold)
                except IntegrityError:
                    await self.db.rollback()
                    summary["sla_policies_skipped"] += 1
        await self.db.commit()

    async def _ensure_users(self, dept_map: dict[str, int], summary: dict[str, Any], *, verbose: bool) -> None:
        test_pwd_hash: str | None = None

        for acc in TEST_ACCOUNTS:
            email = acc["email"].strip().lower()
            stmt = select(User).where(User.email == email)
            existing = (await self.db.execute(stmt)).scalar_one_or_none()
            if existing is not None:
                summary["users_skipped"] += 1
                if verbose:
                    logger.info("  ✓ Existing Test User: %s (%s)", email, existing.role.value)
            else:
                if test_pwd_hash is None:
                    test_pwd_hash = hash_password(DEFAULT_DEVELOPMENT_PASSWORD)
                try:
                    new_user = User(
                        full_name=acc["full_name"],
                        email=email,
                        phone_number=acc["phone_number"],
                        password_hash=test_pwd_hash,
                        role=acc["role"],
                        status=AccountStatus.ACTIVE,
                    )
                    self.db.add(new_user)
                    await self.db.flush()

                    if acc["extra_type"] == "citizen":
                        self.db.add(
                            Citizen(
                                user_id=new_user.user_id,
                                customer_ref=f"CUST-{new_user.user_id:06d}",
                                address="123 Civic Ward St",
                                ward="Ward 1 - Kempegowda",
                            )
                        )
                    elif acc["extra_type"] == "officer":
                        dept_id = list(dept_map.values())[0] if dept_map else 1
                        self.db.add(
                            DepartmentOfficer(
                                user_id=new_user.user_id,
                                employee_id=f"EMP-{new_user.user_id:06d}",
                                designation="Senior Municipal Inspector",
                                department_id=dept_id,
                            )
                        )
                    elif acc["extra_type"] == "provider":
                        self.db.add(
                            ExecutionProvider(
                                user_id=new_user.user_id,
                                provider_id=f"EP-{new_user.user_id:06d}",
                                provider_type=ExecutionProviderType.CONTRACTED,
                                organization_name="Apex Test Infra Solutions",
                                specialization="Road Repair & Potholes",
                                current_workload=0,
                            )
                        )
                    elif acc["extra_type"] == "analyst":
                        self.db.add(
                            GovernmentAnalyst(
                                user_id=new_user.user_id,
                                employee_id=f"ANA-{new_user.user_id:06d}",
                                jurisdiction="BBMP City-Wide Jurisdiction",
                            )
                        )
                    await self.db.flush()
                    summary["users_created"] += 1
                    if verbose:
                        logger.info("  + Created Test User: %s (%s)", email, acc["role"].value)
                except IntegrityError:
                    await self.db.rollback()
                    summary["users_skipped"] += 1

        await self.db.commit()
