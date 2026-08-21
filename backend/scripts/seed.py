"""Database Seeding Script for CivicSaathi.

Populates initial reference data required for CivicSaathi application startup:
1. Municipal Departments (`departments` table)
2. Complaint Categories (`complaint_categories` table)
3. SLA Policies (`sla_policies` table)

This script is strictly deterministic, idempotent, and safe to execute multiple times against Supabase PostgreSQL.
"""

import asyncio
import os
import sys

# Ensure backend package is in python search path
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
if parent_dir not in sys.path:
    sys.path.insert(0, parent_dir)

from sqlalchemy import select
from app.db.session import AsyncSessionLocal
from app.core.security import hash_password
from app.db.enums import AccountStatus, ExecutionProviderType, UserRole
from app.db.models.complaint import ComplaintCategory
from app.db.models.department import Department
from app.db.models.policy import SLAPolicy
from app.db.models.user import Citizen, DepartmentOfficer, ExecutionProvider, GovernmentAnalyst, User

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


async def seed_reference_data():
    print("==================================================")
    print("      CIVICSAATHI DATABASE SEEDING PROCESS        ")
    print("==================================================")

    async with AsyncSessionLocal() as session:
        # 1. Seed Departments
        print("\n[1/3] Seeding Municipal Departments...")
        seeded_depts = 0
        dept_map = {}
        for dept_data in DEFAULT_DEPARTMENTS:
            stmt = select(Department).where(Department.department_name == dept_data["name"])
            existing = (await session.execute(stmt)).scalar_one_or_none()
            if existing is None:
                new_dept = Department(
                    department_name=dept_data["name"],
                    description=dept_data["description"],
                    contact_number=dept_data["contact"],
                    email=dept_data["email"],
                )
                session.add(new_dept)
                await session.flush()
                dept_map[dept_data["name"]] = new_dept.department_id
                seeded_depts += 1
                print(f"  + Added Department: {dept_data['name']}")
            else:
                dept_map[dept_data["name"]] = existing.department_id
                print(f"  = Existing Department: {dept_data['name']}")

        # 2. Seed Complaint Categories
        print("\n[2/3] Seeding Complaint Categories...")
        seeded_cats = 0
        cat_map = {}
        for cat_data in DEFAULT_CATEGORIES:
            stmt = select(ComplaintCategory).where(ComplaintCategory.category_name == cat_data["name"])
            existing = (await session.execute(stmt)).scalar_one_or_none()
            if existing is None:
                new_cat = ComplaintCategory(category_name=cat_data["name"])
                session.add(new_cat)
                await session.flush()
                cat_map[cat_data["name"]] = new_cat.category_id
                seeded_cats += 1
                print(f"  + Added Category: {cat_data['name']}")
            else:
                cat_map[cat_data["name"]] = existing.category_id
                print(f"  = Existing Category: {cat_data['name']}")

        # 3. Seed SLA Policies
        print("\n[3/3] Seeding Default SLA Policies...")
        seeded_slas = 0
        for cat_name, cat_id in cat_map.items():
            stmt = select(SLAPolicy).where(SLAPolicy.category_id == cat_id)
            existing_policy = (await session.execute(stmt)).scalar_one_or_none()
            if existing_policy is None:
                threshold = DEFAULT_SLA_DAYS.get(cat_name, 3)
                new_policy = SLAPolicy(
                    category_id=cat_id,
                    threshold_days=threshold,
                    recurrence_count=3,
                    recurrence_window_days=180,
                )
                session.add(new_policy)
                seeded_slas += 1
                print(f"  + Added SLA Policy for '{cat_name}': {threshold} days")
            else:
                print(f"  = Existing SLA Policy for '{cat_name}': {existing_policy.threshold_days} days")

        # 4. Seed Development Test Accounts
        print("\n[4/4] Seeding Development Test Accounts...")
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

        seeded_users = 0
        test_pwd_hash = hash_password("TestPass123!")

        for acc in TEST_ACCOUNTS:
            stmt = select(User).where(User.email == acc["email"])
            existing_user = (await session.execute(stmt)).scalar_one_or_none()
            if existing_user is None:
                new_user = User(
                    full_name=acc["full_name"],
                    email=acc["email"],
                    phone_number=acc["phone_number"],
                    password_hash=test_pwd_hash,
                    role=acc["role"],
                    status=AccountStatus.ACTIVE,
                )
                session.add(new_user)
                await session.flush()

                if acc["extra_type"] == "citizen":
                    session.add(Citizen(
                        user_id=new_user.user_id,
                        customer_ref=f"CUST-{new_user.user_id:06d}",
                        address="123 Civic Ward St",
                        ward="Ward 1 - Kempegowda",
                    ))
                elif acc["extra_type"] == "officer":
                    dept_id = list(dept_map.values())[0] if dept_map else 1
                    session.add(DepartmentOfficer(
                        user_id=new_user.user_id,
                        employee_id=f"EMP-{new_user.user_id:06d}",
                        designation="Senior Municipal Inspector",
                        department_id=dept_id,
                    ))
                elif acc["extra_type"] == "provider":
                    session.add(ExecutionProvider(
                        user_id=new_user.user_id,
                        provider_id=f"EP-{new_user.user_id:06d}",
                        provider_type=ExecutionProviderType.CONTRACTED,
                        organization_name="Apex Test Infra Solutions",
                        specialization="Road Repair & Potholes",
                        current_workload=0,
                    ))
                elif acc["extra_type"] == "analyst":
                    session.add(GovernmentAnalyst(
                        user_id=new_user.user_id,
                        employee_id=f"ANA-{new_user.user_id:06d}",
                        jurisdiction="BBMP City-Wide Jurisdiction",
                    ))
                seeded_users += 1
                print(f"  + Added Test User: {acc['email']} ({acc['role'].value})")
            else:
                print(f"  = Existing Test User: {acc['email']} ({acc['role'].value})")

        await session.commit()
        print("\n==================================================")
        print("SEED SUMMARY:")
        print(f"  Departments Added: {seeded_depts}")
        print(f"  Categories Added:  {seeded_cats}")
        print(f"  SLA Policies Added:{seeded_slas}")
        print(f"  Test Accounts Added: {seeded_users}")
        print("==================================================")


if __name__ == "__main__":
    asyncio.run(seed_reference_data())
