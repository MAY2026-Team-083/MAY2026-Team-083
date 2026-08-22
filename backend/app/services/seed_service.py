import logging
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.db.enums import (
    AccountStatus,
    AiVerdict,
    AssignmentRole,
    ComplaintStatus,
    DeliveryStatus,
    EvidenceRole,
    EvidenceType,
    ExecutionProviderType,
    FinalDecision,
    NotificationChannel,
    NotificationEvent,
    PriorityLevel,
    SeverityLevel,
    UserRole,
    WorkStatus,
)
from app.db.models.assignment import Assignment
from app.db.models.complaint import Complaint, ComplaintCategory, ComplaintLocation, ComplaintStatusHistory
from app.db.models.department import Department
from app.db.models.evidence import Evidence
from app.db.models.notification import Notification
from app.db.models.policy import SLAPolicy
from app.db.models.user import Citizen, DepartmentOfficer, ExecutionProvider, GovernmentAnalyst, User
from app.db.models.verification import ResolutionVerification
from app.db.models.work_order import WorkOrder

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
        """Ensures required reference data, development accounts, and rich citizen dashboard demo data exist.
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
            "demo_complaints_created": 0,
            "demo_complaints_skipped": 0,
            "demo_notifications_created": 0,
        }

        if verbose:
            logger.info("Starting development data initialization...")

        dept_map = await self._ensure_departments(summary, verbose=verbose)
        cat_map = await self._ensure_categories(summary, verbose=verbose)
        await self._ensure_sla_policies(cat_map, summary, verbose=verbose)
        user_map = await self._ensure_users(dept_map, summary, verbose=verbose)
        await self._ensure_citizen_demo_data(dept_map, cat_map, user_map, summary, verbose=verbose)

        if verbose:
            logger.info(
                "Development data initialization completed. "
                "Summary: departments(+%d/s%d), categories(+%d/s%d), slas(+%d/s%d), users(+%d/s%d), demo_complaints(+%d/s%d), notifications(+%d)",
                summary["departments_created"],
                summary["departments_skipped"],
                summary["categories_created"],
                summary["categories_skipped"],
                summary["sla_policies_created"],
                summary["sla_policies_skipped"],
                summary["users_created"],
                summary["users_skipped"],
                summary["demo_complaints_created"],
                summary["demo_complaints_skipped"],
                summary["demo_notifications_created"],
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
                    logger.info("  [Skip] Existing Department: %s", name)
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
                    logger.info("  [Skip] Existing Category: %s", name)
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
                    logger.info("  [Skip] Existing SLA Policy for '%s': %d days", cat_name, existing.threshold_days)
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

    async def _ensure_users(self, dept_map: dict[str, int], summary: dict[str, Any], *, verbose: bool) -> dict[str, int]:
        test_pwd_hash: str | None = None
        user_map: dict[str, int] = {}

        for acc in TEST_ACCOUNTS:
            email = acc["email"].strip().lower()
            stmt = select(User).where(User.email == email)
            existing = (await self.db.execute(stmt)).scalar_one_or_none()
            if existing is not None:
                user_map[email] = existing.user_id
                summary["users_skipped"] += 1
                if verbose:
                    logger.info("  [Skip] Existing Test User: %s (%s)", email, existing.role.value)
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
                    user_map[email] = new_user.user_id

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
                    stmt = select(User).where(User.email == email)
                    existing = (await self.db.execute(stmt)).scalar_one()
                    user_map[email] = existing.user_id
                    summary["users_skipped"] += 1

        await self.db.commit()
        return user_map

    async def _ensure_citizen_demo_data(
        self,
        dept_map: dict[str, int],
        cat_map: dict[str, int],
        user_map: dict[str, int],
        summary: dict[str, Any],
        *,
        verbose: bool,
    ) -> None:
        citizen_id = user_map.get("citizen.test@civicsaathi.gov.in")
        officer_id = user_map.get("officer.test@civicsaathi.gov.in")
        provider_id = user_map.get("provider.test@civicsaathi.gov.in")

        if not citizen_id or not officer_id:
            return

        now = datetime.now(timezone.utc).replace(tzinfo=None)

        demo_specs = [
            {
                "docket": "DOCK-2026-001",
                "category": "Roads & Infrastructure",
                "dept": "Roads & Transport Department",
                "title": "Deep pothole near Kempegowda Bus Station entrance",
                "desc": "Dangerous 2-foot pothole on main access road causing vehicle damage and severe traffic slowdowns.",
                "status": ComplaintStatus.SUBMITTED,
                "lat": 12.9780,
                "lng": 77.5730,
                "address": "123 Kempegowda Road, Majestic, Bengaluru",
                "ward": "Ward 1 - Kempegowda",
                "days_ago": 0,
                "hours_ago": 2,
            },
            {
                "docket": "DOCK-2026-002",
                "category": "Water Supply & Drainage",
                "dept": "Water Supply & Sewerage Board",
                "title": "Water pipeline leak near Corporation Circle",
                "desc": "Clean drinking water leaking continuously onto footpath from broken underground main valve.",
                "status": ComplaintStatus.CONFIRMED,
                "lat": 12.9660,
                "lng": 77.5870,
                "address": "Corporation Circle, Gandhinagar, Bengaluru",
                "ward": "Ward 2 - Gandhinagar",
                "days_ago": 1,
                "hours_ago": 4,
            },
            {
                "docket": "DOCK-2026-003",
                "category": "Solid Waste & Sanitation",
                "dept": "Solid Waste Management Department",
                "title": "Garbage dump uncleared near Commercial Street junction",
                "desc": "Overflowing municipal waste bins spilling onto main walkway, attracting stray animals and blocking traffic.",
                "status": ComplaintStatus.ASSIGNED,
                "priority": PriorityLevel.HIGH,
                "severity": SeverityLevel.SEVERE,
                "lat": 12.9820,
                "lng": 77.6080,
                "address": "Commercial Street Junction, Shivajinagar, Bengaluru",
                "ward": "Ward 3 - Shivajinagar",
                "days_ago": 2,
                "hours_ago": 6,
            },
            {
                "docket": "DOCK-2026-004",
                "category": "Electricity & Streetlighting",
                "dept": "Electrical & Energy Department",
                "title": "Faulty streetlights along MG Road stretch",
                "desc": "5 consecutive LED street poles out of service creating dark spots for pedestrians at night.",
                "status": ComplaintStatus.IN_PROGRESS,
                "work_status": WorkStatus.IN_PROGRESS,
                "priority": PriorityLevel.HIGH,
                "lat": 12.9750,
                "lng": 77.6090,
                "address": "MG Road Metro Station North Exit, Bengaluru",
                "ward": "Ward 4 - Shantalanagar",
                "days_ago": 3,
                "hours_ago": 8,
            },
            {
                "docket": "DOCK-2026-005",
                "category": "Public Parks & Environment",
                "dept": "Horticulture & Environment Department",
                "title": "Fallen tree branch blocking park footpath in Cubbon Park",
                "desc": "Large eucalyptus branch snapped off during rainstorm, blocking primary jogging track.",
                "status": ComplaintStatus.RESOLVED,
                "work_status": WorkStatus.COMPLETED,
                "decision": FinalDecision.PENDING,
                "priority": PriorityLevel.MEDIUM,
                "lat": 12.9760,
                "lng": 77.5920,
                "address": "Cubbon Park Gate 3, Sampangiramanagar, Bengaluru",
                "ward": "Ward 5 - Sampangiramanagar",
                "days_ago": 5,
                "resolved_days_ago": 1,
            },
            {
                "docket": "DOCK-2026-006",
                "category": "Roads & Infrastructure",
                "dept": "Roads & Transport Department",
                "title": "Broken footpath pavers on Indiranagar 100ft Road",
                "desc": "Uneven and missing concrete paving slabs near bus stop pose tripping hazard for seniors.",
                "status": ComplaintStatus.VERIFIED,
                "work_status": WorkStatus.COMPLETED,
                "decision": FinalDecision.APPROVED,
                "priority": PriorityLevel.MEDIUM,
                "lat": 12.9783,
                "lng": 77.6408,
                "address": "100ft Road Indiranagar, Hoysala Nagar, Bengaluru",
                "ward": "Ward 6 - Hoysala Nagar",
                "days_ago": 8,
                "resolved_days_ago": 2,
            },
            {
                "docket": "DOCK-2026-007",
                "category": "Water Supply & Drainage",
                "dept": "Water Supply & Sewerage Board",
                "title": "Blocked stormwater drain causing waterlogging near Koramangala 5th Block",
                "desc": "Heavy silt accumulation in storm drain causing 1-foot standing water on residential cross road.",
                "status": ComplaintStatus.CLOSED,
                "work_status": WorkStatus.COMPLETED,
                "decision": FinalDecision.APPROVED,
                "priority": PriorityLevel.HIGH,
                "lat": 12.9350,
                "lng": 77.6240,
                "address": "8th Main Rd, Koramangala 5th Block, Bengaluru",
                "ward": "Ward 7 - Koramangala",
                "days_ago": 14,
                "resolved_days_ago": 7,
            },
            {
                "docket": "DOCK-2026-008",
                "category": "Roads & Infrastructure",
                "dept": "Roads & Transport Department",
                "title": "Road patch failure near Jayanagar 4th Block Complex",
                "desc": "Pothole asphalt patch sank after rain; road surface damaged again in same spot.",
                "status": ComplaintStatus.REOPENED,
                "parent_docket": "DOCK-2026-007",
                "priority": PriorityLevel.HIGH,
                "lat": 12.9280,
                "lng": 77.5830,
                "address": "4th Block Shopping Complex, Jayanagar, Bengaluru",
                "ward": "Ward 8 - Jayanagar",
                "days_ago": 20,
                "hours_ago": 12,
            },
            {
                "docket": "DOCK-2026-009",
                "category": "Solid Waste & Sanitation",
                "dept": "Solid Waste Management Department",
                "title": "Debris dump near Malleshwaram 8th Main Market",
                "desc": "Construction debris dumped on road corner near vegetable market.",
                "status": ComplaintStatus.IN_PROGRESS,
                "work_status": WorkStatus.IN_PROGRESS,
                "returned_before": True,
                "priority": PriorityLevel.MEDIUM,
                "lat": 12.9960,
                "lng": 77.5710,
                "address": "8th Main Rd Malleshwaram, Bengaluru",
                "ward": "Ward 9 - Malleshwaram",
                "days_ago": 6,
                "hours_ago": 10,
            },
            {
                "docket": "DOCK-2026-010",
                "category": "Solid Waste & Sanitation",
                "dept": "Solid Waste Management Department",
                "title": "Hazardous waste spill near Silk Board Junction",
                "desc": "Industrial chemical container spill on side lane requiring urgent municipal hazmat cleanup.",
                "status": ComplaintStatus.ASSIGNED,
                "priority": PriorityLevel.CRITICAL,
                "severity": SeverityLevel.HAZARDOUS,
                "overdue": True,
                "lat": 12.9170,
                "lng": 77.6230,
                "address": "Silk Board Flyover Ramp, Madivala, Bengaluru",
                "ward": "Ward 10 - Madivala",
                "days_ago": 4,
                "hours_ago": 14,
            },
            {
                "docket": "DOCK-2026-011",
                "category": "Roads & Infrastructure",
                "dept": "Roads & Transport Department",
                "title": "Damaged speed breaker near HSR Layout Sector 1 School",
                "desc": "Rubber speed hump bolts loose, creating sharp metal edges near school crossing.",
                "status": ComplaintStatus.IN_PROGRESS,
                "work_status": WorkStatus.IN_PROGRESS,
                "priority": PriorityLevel.HIGH,
                "approaching_sla": True,
                "lat": 12.9120,
                "lng": 77.6440,
                "address": "Sector 1 HSR Layout, Bengaluru",
                "ward": "Ward 11 - HSR Layout",
                "days_ago": 2,
                "hours_ago": 16,
            },
            {
                "docket": "DOCK-2026-012",
                "category": "Electricity & Streetlighting",
                "dept": "Electrical & Energy Department",
                "title": "Hanging loose electrical wire on Old Airport Road",
                "desc": "Dangling overhead service wire low over service road.",
                "status": ComplaintStatus.CLOSED,
                "work_status": WorkStatus.COMPLETED,
                "decision": FinalDecision.APPROVED,
                "lat": 12.9600,
                "lng": 77.6480,
                "address": "HAL Airport Rd, Domlur, Bengaluru",
                "ward": "Ward 12 - Domlur",
                "days_ago": 25,
                "resolved_days_ago": 20,
            },
            {
                "docket": "DOCK-2026-013",
                "category": "Water Supply & Drainage",
                "dept": "Water Supply & Sewerage Board",
                "title": "Low water pressure in Rajajinagar 1st Block",
                "desc": "Municipal water supply pressure dropped significantly over 3 consecutive days.",
                "status": ComplaintStatus.CLOSED,
                "work_status": WorkStatus.COMPLETED,
                "decision": FinalDecision.APPROVED,
                "lat": 12.9890,
                "lng": 77.5550,
                "address": "1st Block Rajajinagar, Bengaluru",
                "ward": "Ward 13 - Rajajinagar",
                "days_ago": 30,
                "resolved_days_ago": 26,
            },
            {
                "docket": "DOCK-2026-014",
                "category": "Public Parks & Environment",
                "dept": "Horticulture & Environment Department",
                "title": "Damaged children playground swing in JP Nagar Park",
                "desc": "Chain broken on swing set in municipal playground area.",
                "status": ComplaintStatus.CLOSED,
                "work_status": WorkStatus.COMPLETED,
                "decision": FinalDecision.APPROVED,
                "lat": 12.9080,
                "lng": 77.5850,
                "address": "JP Nagar 2nd Phase Park, Bengaluru",
                "ward": "Ward 14 - JP Nagar",
                "days_ago": 35,
                "resolved_days_ago": 31,
            },
            {
                "docket": "DOCK-2026-015",
                "category": "Roads & Infrastructure",
                "dept": "Roads & Transport Department",
                "title": "Faded zebra crossing lines near Richmond Circle",
                "desc": "Pedestrian crosswalk lines faded, invisible to oncoming traffic.",
                "status": ComplaintStatus.CLOSED,
                "work_status": WorkStatus.COMPLETED,
                "decision": FinalDecision.APPROVED,
                "lat": 12.9600,
                "lng": 77.5970,
                "address": "Richmond Circle Flyover, Richmond Town, Bengaluru",
                "ward": "Ward 15 - Richmond Town",
                "days_ago": 40,
                "resolved_days_ago": 36,
            },
        ]

        for spec in demo_specs:
            docket = spec["docket"]
            stmt = select(Complaint).where(Complaint.docket_number == docket)
            existing = (await self.db.execute(stmt)).scalar_one_or_none()

            if existing is not None:
                summary["demo_complaints_skipped"] += 1
                if verbose:
                    logger.info("  [Skip] Existing Demo Complaint: %s", docket)
                continue

            sub_date = now - timedelta(days=spec.get("days_ago", 0), hours=spec.get("hours_ago", 0))
            res_date = now - timedelta(days=spec.get("resolved_days_ago", 0)) if "resolved_days_ago" in spec else None

            cat_id = cat_map.get(spec["category"])
            dept_id = dept_map.get(spec["dept"])

            try:
                new_complaint = Complaint(
                    docket_number=docket,
                    parent_ticket_number=spec.get("parent_docket"),
                    citizen_id=citizen_id,
                    category_id=cat_id,
                    title=spec["title"],
                    description=spec["desc"],
                    status=spec["status"],
                    submission_date=sub_date,
                    resolution_date=res_date,
                    created_at=sub_date,
                )
                self.db.add(new_complaint)
                await self.db.flush()
                c_id = new_complaint.complaint_id

                # 1. Location
                self.db.add(
                    ComplaintLocation(
                        complaint_id=c_id,
                        latitude=Decimal(str(spec["lat"])),
                        longitude=Decimal(str(spec["lng"])),
                        address=spec["address"],
                        ward=spec["ward"],
                        district="Bengaluru Urban",
                        is_gps_captured=True,
                    )
                )

                # 2. Status History
                self.db.add(
                    ComplaintStatusHistory(
                        complaint_id=c_id,
                        old_status=None,
                        new_status=ComplaintStatus.SUBMITTED,
                        remarks="Complaint registered by citizen",
                        updated_by=citizen_id,
                        updated_at=sub_date,
                    )
                )

                # Notification for Submission
                self.db.add(
                    Notification(
                        complaint_id=c_id,
                        recipient_user_id=citizen_id,
                        event_type=NotificationEvent.COMPLAINT_SUBMITTED,
                        channel=NotificationChannel.IN_APP,
                        message=f"Complaint '{spec['title']}' registered successfully (Docket: {docket}).",
                        is_read=(spec["status"] == ComplaintStatus.CLOSED),
                        sent_at=sub_date,
                    )
                )
                summary["demo_notifications_created"] += 1

                # 3. Assignment if status >= ASSIGNED
                if spec["status"] in (
                    ComplaintStatus.ASSIGNED,
                    ComplaintStatus.IN_PROGRESS,
                    ComplaintStatus.RESOLVED,
                    ComplaintStatus.VERIFIED,
                    ComplaintStatus.CLOSED,
                    ComplaintStatus.REOPENED,
                ):
                    assigned_dt = sub_date + timedelta(hours=2)
                    deadline_dt = assigned_dt + timedelta(days=DEFAULT_SLA_DAYS.get(spec["category"], 3))
                    if spec.get("overdue"):
                        deadline_dt = sub_date - timedelta(days=1)
                    elif spec.get("approaching_sla"):
                        deadline_dt = now + timedelta(hours=8)

                    asgn = Assignment(
                        complaint_id=c_id,
                        department_id=dept_id or 1,
                        role=AssignmentRole.OWNER,
                        assigned_by=officer_id,
                        priority=spec.get("priority", PriorityLevel.MEDIUM),
                        severity=spec.get("severity", SeverityLevel.MODERATE),
                        assigned_date=assigned_dt,
                        deadline=deadline_dt,
                    )
                    self.db.add(asgn)
                    await self.db.flush()

                    self.db.add(
                        ComplaintStatusHistory(
                            complaint_id=c_id,
                            old_status=ComplaintStatus.SUBMITTED,
                            new_status=ComplaintStatus.ASSIGNED,
                            remarks=f"Assigned to {spec['dept']}",
                            updated_by=officer_id,
                            updated_at=assigned_dt,
                        )
                    )

                    self.db.add(
                        Notification(
                            complaint_id=c_id,
                            recipient_user_id=citizen_id,
                            event_type=NotificationEvent.COMPLAINT_ASSIGNED,
                            channel=NotificationChannel.IN_APP,
                            message=f"Ticket {docket} assigned to {spec['dept']}.",
                            is_read=(spec["status"] == ComplaintStatus.CLOSED),
                            sent_at=assigned_dt,
                        )
                    )
                    summary["demo_notifications_created"] += 1

                    # 4. Work Order if IN_PROGRESS or beyond
                    if "work_status" in spec or spec["status"] in (
                        ComplaintStatus.IN_PROGRESS,
                        ComplaintStatus.RESOLVED,
                        ComplaintStatus.VERIFIED,
                        ComplaintStatus.CLOSED,
                    ):
                        wo = WorkOrder(
                            assignment_id=asgn.assignment_id,
                            execution_provider_id=provider_id,
                            work_status=spec.get("work_status", WorkStatus.IN_PROGRESS),
                            scheduled_date=assigned_dt + timedelta(hours=4),
                            completion_deadline=deadline_dt,
                            instructions="Execute site inspection and repair per municipal standards.",
                            completed_at=res_date,
                        )
                        self.db.add(wo)
                        await self.db.flush()

                        # Evidence Comment / Update
                        self.db.add(
                            Evidence(
                                complaint_id=c_id,
                                work_order_id=wo.work_order_id,
                                evidence_type=EvidenceType.IMAGE,
                                evidence_role=EvidenceRole.SUBMISSION,
                                media_url="https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&auto=format&fit=crop&q=60",
                                content_type="image/jpeg",
                                text_content="Site photo attached during complaint submission.",
                                uploaded_by=citizen_id,
                                uploaded_at=sub_date,
                            )
                        )

                        if spec["status"] in (ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.CLOSED):
                            self.db.add(
                                Evidence(
                                    complaint_id=c_id,
                                    work_order_id=wo.work_order_id,
                                    evidence_type=EvidenceType.IMAGE,
                                    evidence_role=EvidenceRole.AFTER_RESOLUTION,
                                    media_url="https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=800&auto=format&fit=crop&q=60",
                                    content_type="image/jpeg",
                                    text_content="Completion proof uploaded by field execution team.",
                                    uploaded_by=provider_id,
                                    uploaded_at=res_date or (sub_date + timedelta(days=2)),
                                )
                            )

                            self.db.add(
                                ResolutionVerification(
                                    complaint_id=c_id,
                                    work_order_id=wo.work_order_id,
                                    ai_match_score=Decimal("94.50"),
                                    ai_verdict=AiVerdict.MATCH,
                                    final_decision=spec.get("decision", FinalDecision.APPROVED),
                                    decided_by=officer_id,
                                    decided_at=res_date or (sub_date + timedelta(days=2)),
                                )
                            )

                            self.db.add(
                                Notification(
                                    complaint_id=c_id,
                                    recipient_user_id=citizen_id,
                                    event_type=NotificationEvent.COMPLAINT_CLOSED,
                                    channel=NotificationChannel.IN_APP,
                                    message=f"Complaint {docket} marked resolved by municipal officer.",
                                    is_read=(spec["status"] == ComplaintStatus.CLOSED),
                                    sent_at=res_date or (sub_date + timedelta(days=2)),
                                )
                            )
                            summary["demo_notifications_created"] += 1

                await self.db.flush()
                summary["demo_complaints_created"] += 1
                if verbose:
                    logger.info("  + Created Demo Complaint: %s (%s)", docket, spec["status"].value)
            except IntegrityError:
                await self.db.rollback()
                summary["demo_complaints_skipped"] += 1

        await self.db.commit()
