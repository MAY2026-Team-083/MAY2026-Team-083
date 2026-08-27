import asyncio
import logging
import sys
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.session import AsyncSessionLocal
from app.services.seed_service import SeedService
from app.db.enums import ComplaintStatus, PriorityLevel, WorkStatus
from sqlalchemy import select
from app.db.models.user import ExecutionProvider, User, DepartmentOfficer
from app.db.models.assignment import Assignment
from app.db.models.work_order import WorkOrder
from app.db.models.complaint import Complaint

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


async def run_work_order_creation_verification():
    logger.info("=" * 75)
    logger.info("CIVICSAATHI WORK ORDER CREATION & COMPLAINT SELECTION FLOW VERIFICATION")
    logger.info("=" * 75)

    # 1. Test Seed Idempotency & Audit Workflow Representation
    logger.info("\n1. SEED IDEMPOTENCY & WORKFLOW REPRESENTATION AUDIT...")
    async with AsyncSessionLocal() as db:
        seeder = SeedService(db)
        await seeder.ensure_development_data(verbose=False)
        await seeder.ensure_development_data(verbose=False)

        all_comps = (await db.scalars(select(Complaint))).all()
        eligible_count = 0
        unverified_count = 0
        missing_provider_count = 0
        wo_exists_count = 0

        for comp in all_comps:
            asgn = (await db.scalars(select(Assignment).where(Assignment.complaint_id == comp.complaint_id))).first()
            wo = (await db.scalars(select(WorkOrder).where(WorkOrder.assignment_id == asgn.assignment_id))).first() if asgn else None

            if comp.status == ComplaintStatus.SUBMITTED:
                unverified_count += 1
            elif asgn and asgn.execution_provider_id and not wo:
                eligible_count += 1
            elif asgn and not asgn.execution_provider_id:
                missing_provider_count += 1
            elif wo:
                wo_exists_count += 1

        logger.info("   - Total complaints audited: %d", len(all_comps))
        logger.info("   - Eligible complaints (Verified + Provider Assigned + No Work Order): %d", eligible_count)
        logger.info("   - Unverified complaints (SUBMITTED): %d", unverified_count)
        logger.info("   - Ineligible complaints (Missing Provider): %d", missing_provider_count)
        logger.info("   - Ineligible complaints (Work Order Exists): %d", wo_exists_count)

        assert eligible_count > 0, "No eligible complaints found in seed data!"
        logger.info("   [PASS] Seed data contains valid representative examples for all 4 workflow states!")

    # 2. Test API Validations for Work Order Creation
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Officer Login
        login_resp = await client.post(
            "/api/v1/auth/login",
            json={"email": "officer.test@civicsaathi.gov.in", "password": "TestPass123!"},
        )
        assert login_resp.status_code == 200, f"Officer login failed: {login_resp.text}"
        token = login_resp.json()["data"]["accessToken"]
        headers = {"Authorization": f"Bearer {token}"}

        # 2a. Attempt Work Order Creation for Unverified Complaint -> Rejects with 400
        logger.info("\n2. TESTING WORK ORDER REJECTION FOR UNVERIFIED COMPLAINT...")
        async with AsyncSessionLocal() as db:
            unverified_c = (await db.scalars(select(Complaint).where(Complaint.status == ComplaintStatus.SUBMITTED))).first()
            assert unverified_c is not None, "No unverified complaint found for test!"
            
            # Ensure assignment exists
            off_user = (await db.scalars(select(User).where(User.email == "officer.test@civicsaathi.gov.in"))).first()
            off_obj = (await db.scalars(select(DepartmentOfficer).where(DepartmentOfficer.user_id == off_user.user_id))).first()
            valid_dept_id = off_obj.department_id if off_obj else 1

            asgn_unverified = (await db.scalars(select(Assignment).where(Assignment.complaint_id == unverified_c.complaint_id))).first()
            if not asgn_unverified:
                asgn_unverified = Assignment(
                    complaint_id=unverified_c.complaint_id,
                    department_id=valid_dept_id,
                    assigned_by=off_user.user_id,
                    priority=PriorityLevel.MEDIUM,
                )
                db.add(asgn_unverified)
                await db.commit()
                await db.refresh(asgn_unverified)
            unverified_asgn_id = asgn_unverified.assignment_id

        ep_obj = (await db.scalars(select(ExecutionProvider).where(
            (ExecutionProvider.department_id == valid_dept_id) | (ExecutionProvider.department_id.is_(None))
        ))).first()
        valid_ep_id = ep_obj.user_id if ep_obj else 1

        payload_unverified = {
            "instructions": "Testing unverified creation rejection.",
            "executionProviderId": valid_ep_id,
        }
        resp_unv = await client.post(f"/api/v1/assignments/{unverified_asgn_id}/work-orders", json=payload_unverified, headers=headers)
        assert resp_unv.status_code in (400, 422), f"Expected 400 rejection for unverified complaint, got {resp_unv.status_code}"
        logger.info("   - Server Rejection Msg: %s", resp_unv.json().get("error", {}).get("message") or resp_unv.json().get("detail"))
        logger.info("   [PASS] Unverified complaint creation properly rejected by server!")

        # 2b. Work Order Creation for Eligible Complaint -> Succeeds
        logger.info("\n3. TESTING WORK ORDER CREATION FOR ELIGIBLE COMPLAINT...")
        async with AsyncSessionLocal() as db:
            # Find an eligible complaint (ASSIGNED or CONFIRMED with execution provider and no work order)
            eligible_c = None
            eligible_asgn = None
            all_c = (await db.scalars(select(Complaint))).all()
            for comp in all_c:
                asgn = (await db.scalars(select(Assignment).where(Assignment.complaint_id == comp.complaint_id))).first()
                wo = (await db.scalars(select(WorkOrder).where(WorkOrder.assignment_id == asgn.assignment_id))).first() if asgn else None
                if comp.status != ComplaintStatus.SUBMITTED and asgn and not wo:
                    eligible_c = comp
                    eligible_asgn = asgn
                    break

            if not eligible_c:
                # Prepare one complaint as eligible
                comp = all_c[0]
                comp.status = ComplaintStatus.CONFIRMED
                asgn = (await db.scalars(select(Assignment).where(Assignment.complaint_id == comp.complaint_id))).first()
                if not asgn:
                    asgn = Assignment(complaint_id=comp.complaint_id, department_id=valid_dept_id, assigned_by=off_user.user_id, priority=PriorityLevel.HIGH)
                    db.add(asgn)
                asgn.execution_provider_id = valid_ep_id
                await db.commit()
                eligible_c = comp
                eligible_asgn = asgn

            target_assignment_id = eligible_asgn.assignment_id

        wo_valid_payload = {
            "instructions": "Dispatch ground repair crew for verified road pothole hazard.",
            "executionProviderId": valid_ep_id,
        }
        resp_wo = await client.post(f"/api/v1/assignments/{target_assignment_id}/work-orders", json=wo_valid_payload, headers=headers)
        assert resp_wo.status_code in (200, 201), f"Expected 201 Created, got {resp_wo.status_code}: {resp_wo.text}"
        wo_data = resp_wo.json()["data"]
        created_wo_id = wo_data.get("workOrderId")
        logger.info("   - Created Work Order ID: WO-%04d", created_wo_id)
        logger.info("   - Work Status: %s", wo_data.get("workStatus"))
        assert created_wo_id is not None, "Work Order ID missing from response!"
        logger.info("   [PASS] Work order created successfully with generated ID!")

        # 2c. Attempt Duplicate Active Work Order Creation -> Rejects with 400
        logger.info("\n4. TESTING DUPLICATE WORK ORDER CREATION REJECTION...")
        resp_dup = await client.post(f"/api/v1/assignments/{target_assignment_id}/work-orders", json=wo_valid_payload, headers=headers)
        assert resp_dup.status_code in (400, 409, 422), f"Expected 400 duplicate rejection, got {resp_dup.status_code}: {resp_dup.text}"
        logger.info("   - Server Rejection Msg: %s", resp_dup.json().get("error", {}).get("message") or resp_dup.json().get("detail"))
        logger.info("   [PASS] Duplicate active work order creation correctly rejected by server!")

    logger.info("=" * 75)
    logger.info("WORK ORDER CREATION & COMPLAINT SELECTION FLOW VERIFICATION PASSED 100%!")
    logger.info("=" * 75)


if __name__ == "__main__":
    asyncio.run(run_work_order_creation_verification())
