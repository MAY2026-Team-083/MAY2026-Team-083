import asyncio
import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from sqlalchemy import select, func
from app.db.session import AsyncSessionLocal
from app.services.seed_service import SeedService
from app.db.models.user import User
from app.db.models.department import Department
from app.db.models.complaint import Complaint, MunicipalWard
from app.db.models.work_order import WorkOrder
from app.db.models.tender import Tender, TenderBid, Project, ProjectMilestone

from app.db.models.notification import Notification

async def verify_demo_seed():
    print("============================================================")
    print("CIVICSAATHI DEMONSTRATION SEED SYSTEM & IDEMPOTENCY AUDIT")
    print("============================================================")

    async with AsyncSessionLocal() as session:
        seed_svc = SeedService(session)

        # RUN 1: Seeding / Reconciling dataset
        print("\n1. Executing Seed Run 1...")
        await seed_svc.ensure_demo_dataset(version=1, verbose=False)

        # Collect Baseline Counts
        c_users = await session.scalar(select(func.count(User.user_id))) or 0
        c_depts = await session.scalar(select(func.count(Department.department_id))) or 0
        c_wards = await session.scalar(select(func.count(MunicipalWard.ward_id))) or 0
        c_complaints = await session.scalar(select(func.count(Complaint.complaint_id))) or 0
        c_work_orders = await session.scalar(select(func.count(WorkOrder.work_order_id))) or 0
        c_tenders = await session.scalar(select(func.count(Tender.tender_id))) or 0
        c_bids = await session.scalar(select(func.count(TenderBid.bid_id))) or 0
        c_projects = await session.scalar(select(func.count(Project.project_id))) or 0
        c_milestones = await session.scalar(select(func.count(ProjectMilestone.milestone_id))) or 0
        c_notifs = await session.scalar(select(func.count(Notification.notification_id))) or 0

        print("  Baseline Record Counts:")
        print(f"    Users: {c_users}")
        print(f"    Departments: {c_depts}")
        print(f"    Wards: {c_wards}")
        print(f"    Complaints: {c_complaints}")
        print(f"    Work Orders: {c_work_orders}")
        print(f"    Tenders: {c_tenders}")
        print(f"    Bids: {c_bids}")
        print(f"    Projects: {c_projects}")
        print(f"    Milestones: {c_milestones}")
        print(f"    Notifications: {c_notifs}")

        assert c_users > 0, "No users seeded!"
        assert c_complaints > 0, "No complaints seeded!"
        assert c_work_orders > 0, "No work orders seeded!"
        assert c_tenders > 0, "No tenders seeded!"
        assert c_projects > 0, "No projects seeded!"

        # RUN 2: Testing Idempotency
        print("\n2. Executing Seed Run 2 (Idempotency Test)...")
        await seed_svc.ensure_demo_dataset(version=1, verbose=False)

        c_users_run2 = await session.scalar(select(func.count(User.user_id))) or 0
        c_complaints_run2 = await session.scalar(select(func.count(Complaint.complaint_id))) or 0
        c_wo_run2 = await session.scalar(select(func.count(WorkOrder.work_order_id))) or 0

        assert c_users == c_users_run2, f"Users count changed! {c_users} -> {c_users_run2}"
        assert c_complaints == c_complaints_run2, f"Complaints count changed! {c_complaints} -> {c_complaints_run2}"
        assert c_work_orders == c_wo_run2, f"Work Orders count changed! {c_work_orders} -> {c_wo_run2}"
        print("  Run 2 Idempotency PASS: Counts strictly identical!")

        # RUN 3: Testing Idempotency
        print("\n3. Executing Seed Run 3 (Idempotency Test)...")
        await seed_svc.ensure_demo_dataset(version=1, verbose=False)

        c_users_run3 = await session.scalar(select(func.count(User.user_id))) or 0
        c_complaints_run3 = await session.scalar(select(func.count(Complaint.complaint_id))) or 0

        assert c_users == c_users_run3, f"Users count changed! {c_users} -> {c_users_run3}"
        assert c_complaints == c_complaints_run3, f"Complaints count changed! {c_complaints} -> {c_complaints_run3}"
        print("  Run 3 Idempotency PASS: Counts strictly identical!")

        print("\n============================================================")
        print("DEMONSTRATION SEED SYSTEM VERIFIED AND PASSED PERFECTLY!")
        print("============================================================")

if __name__ == "__main__":
    asyncio.run(verify_demo_seed())
