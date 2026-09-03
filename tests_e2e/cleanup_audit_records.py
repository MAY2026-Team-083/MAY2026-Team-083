"""Safe Test Record Cleanup Script: Eliminates only audit test data with E2E_AUDIT_ prefix."""

import sys
import os
import asyncio

backend_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend"))
if backend_path not in sys.path:
    sys.path.insert(0, backend_path)

from app.db.session import AsyncSessionLocal
from app.db.models.complaint import Complaint
from app.db.models.tender import Tender, Project
from app.db.models.department import Department
from sqlalchemy import select, delete

AUDIT_PREFIX = "E2E_AUDIT_"

async def cleanup_test_records():
    print("\n--- Starting Safe E2E Audit Record Cleanup ---")
    async with AsyncSessionLocal() as session:
        # 1. Projects
        proj_stmt = select(Project).where(Project.project_name.like(f"%{AUDIT_PREFIX}%"))
        proj_res = await session.execute(proj_stmt)
        projects = proj_res.scalars().all()
        print(f"  Found {len(projects)} audit test project(s) to remove.")
        for p in projects:
            await session.delete(p)

        # 2. Tenders
        tender_stmt = select(Tender).where(Tender.title.like(f"%{AUDIT_PREFIX}%"))
        tender_res = await session.execute(tender_stmt)
        tenders = tender_res.scalars().all()
        print(f"  Found {len(tenders)} audit test tender(s) to remove.")
        for t in tenders:
            await session.delete(t)

        # 3. Complaints
        comp_stmt = select(Complaint).where(Complaint.title.like(f"%{AUDIT_PREFIX}%"))
        comp_res = await session.execute(comp_stmt)
        complaints = comp_res.scalars().all()
        print(f"  Found {len(complaints)} audit test complaint(s) to remove.")
        for c in complaints:
            await session.delete(c)

        # 4. Departments
        dept_stmt = select(Department).where(Department.department_name.like(f"%{AUDIT_PREFIX}%"))
        dept_res = await session.execute(dept_stmt)
        depts = dept_res.scalars().all()
        print(f"  Found {len(depts)} audit test department(s) to remove.")
        for d in depts:
            await session.delete(d)

        await session.commit()
        print("--- Safe Cleanup Complete! All Audit Drift Cleared ---")

if __name__ == "__main__":
    asyncio.run(cleanup_test_records())
