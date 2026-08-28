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

from app.db.models.operational_template import OperationalTemplate
from app.db.models.seed_metadata import DemoSeedMetadata
from app.db.models.notification import Notification


async def verify_demo_seed():
    print("============================================================")
    print("CIVICSAATHI DEMONSTRATION SEED SYSTEM & IDEMPOTENCY AUDIT")
    print("============================================================")

    async with AsyncSessionLocal() as session:
        seed_svc = SeedService(session)

        # RUN 1: Seeding / Reconciling dataset
        print("\n1. Executing Seed Run 1...")
        await seed_svc.ensure_demo_dataset(version=4, verbose=False)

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
        c_tmpls = await session.scalar(select(func.count(OperationalTemplate.template_id))) or 0
        c_meta = await session.scalar(select(func.count(DemoSeedMetadata.seed_id))) or 0

        print("  Baseline Record Counts:")
        print(f"    Users: {c_users}")
        print(f"    Departments: {c_depts}")
        print(f"    Wards: {c_wards}")
        print(f"    Complaints: {c_complaints}")
        print(f"    Work Orders: {c_work_orders}")
        print(f"    Operational Templates: {c_tmpls}")
        print(f"    Tenders: {c_tenders}")
        print(f"    Projects: {c_projects}")
        print(f"    Seed Metadata Rows: {c_meta}")

        assert c_users > 0, "No users seeded!"
        assert c_complaints > 0, "No complaints seeded!"
        assert c_work_orders > 0, "No work orders seeded!"
        assert c_tmpls > 0, "No operational templates seeded!"

        # Verify template code uniqueness
        total_tmpl_codes = await session.scalar(select(func.count(OperationalTemplate.template_code))) or 0
        distinct_tmpl_codes = await session.scalar(select(func.count(func.distinct(OperationalTemplate.template_code)))) or 0
        assert total_tmpl_codes == distinct_tmpl_codes, f"Duplicate template codes detected! Total {total_tmpl_codes} != Distinct {distinct_tmpl_codes}"
        print(f"  Template Code Uniqueness PASS: {total_tmpl_codes} total == {distinct_tmpl_codes} distinct codes")

        # RUNS 2 to 10: Testing Idempotency repeatedly
        for run_idx in range(2, 11):
            print(f"\nExecuting Seed Run {run_idx} (Idempotency Test)...")
            await seed_svc.ensure_demo_dataset(version=4, verbose=False)

            c_users_run = await session.scalar(select(func.count(User.user_id))) or 0
            c_complaints_run = await session.scalar(select(func.count(Complaint.complaint_id))) or 0
            c_wo_run = await session.scalar(select(func.count(WorkOrder.work_order_id))) or 0
            c_tmpls_run = await session.scalar(select(func.count(OperationalTemplate.template_id))) or 0
            c_meta_run = await session.scalar(select(func.count(DemoSeedMetadata.seed_id))) or 0

            assert c_users == c_users_run, f"Run {run_idx}: Users count changed! {c_users} -> {c_users_run}"
            assert c_complaints == c_complaints_run, f"Run {run_idx}: Complaints count changed! {c_complaints} -> {c_complaints_run}"
            assert c_work_orders == c_wo_run, f"Run {run_idx}: Work Orders count changed! {c_work_orders} -> {c_wo_run}"
            assert c_tmpls == c_tmpls_run, f"Run {run_idx}: Operational Templates count changed! {c_tmpls} -> {c_tmpls_run}"
            assert c_meta == c_meta_run, f"Run {run_idx}: Seed Metadata count changed! {c_meta} -> {c_meta_run}"

        print("\n============================================================")
        print("10-RUN DEMONSTRATION SEED SYSTEM IDEMPOTENCY AUDIT PASSED 100% PERFECTLY!")
        print("============================================================")

if __name__ == "__main__":
    asyncio.run(verify_demo_seed())
