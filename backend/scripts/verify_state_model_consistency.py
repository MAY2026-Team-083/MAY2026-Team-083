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
from sqlalchemy import select, func
from app.db.models.user import ExecutionProvider, User, DepartmentOfficer
from app.db.models.assignment import Assignment
from app.db.models.work_order import WorkOrder
from app.db.models.complaint import Complaint
from app.db.models.department import Department

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


async def run_state_model_consistency_verification():
    logger.info("=" * 70)
    logger.info("CIVICSAATHI COMPLAINT CASE FILE STATE MODEL CONSISTENCY VERIFICATION")
    logger.info("=" * 70)

    # 1. Test Seed Idempotency & Seed Audit
    logger.info("\n1. TESTING SEED IDEMPOTENCY & AUDITING DB FOR CONTRADICTORY STATES...")
    async with AsyncSessionLocal() as db:
        seeder = SeedService(db)
        await seeder.ensure_development_data(verbose=False)
        
        # Second run for idempotency check
        await seeder.ensure_development_data(verbose=False)
        
        # Audit for contradictory records
        all_comps = (await db.scalars(select(Complaint))).all()
        contradictory_assigned = 0
        contradictory_in_progress = 0

        for comp in all_comps:
            asgn = (await db.scalars(select(Assignment).where(Assignment.complaint_id == comp.complaint_id))).first()
            wo = (await db.scalars(select(WorkOrder).where(WorkOrder.assignment_id == asgn.assignment_id))).first() if asgn else None
            
            # Rule 1: Status ASSIGNED but no provider
            if comp.status == ComplaintStatus.ASSIGNED and (not asgn or not asgn.execution_provider_id):
                contradictory_assigned += 1
                logger.error("   ❌ Contradictory Record Found: Complaint #%d has status ASSIGNED but no execution provider!", comp.complaint_id)

            # Rule 2: Status IN_PROGRESS but no work order
            if comp.status == ComplaintStatus.IN_PROGRESS and not wo:
                contradictory_in_progress += 1
                logger.error("   ❌ Contradictory Record Found: Complaint #%d has status IN_PROGRESS but no WorkOrder!", comp.complaint_id)

        assert contradictory_assigned == 0, f"Found {contradictory_assigned} complaints with ASSIGNED status but missing execution provider!"
        assert contradictory_in_progress == 0, f"Found {contradictory_in_progress} complaints with IN_PROGRESS status but missing WorkOrder!"
        logger.info("   - Total complaints audited: %d", len(all_comps))
        logger.info("   - Contradictory ASSIGNED records (no provider): 0")
        logger.info("   - Contradictory IN_PROGRESS records (no work order): 0")
        logger.info("   [PASS] Seed data audit clean and 100% consistent!")

    # 2. Test API State Transitions
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Login as Officer
        login_resp = await client.post(
            "/api/v1/auth/login",
            json={"email": "officer.test@civicsaathi.gov.in", "password": "TestPass123!"},
        )
        assert login_resp.status_code == 200, f"Officer login failed: {login_resp.text}"
        token = login_resp.json()["data"]["accessToken"]
        headers = {"Authorization": f"Bearer {token}"}

        # Fetch Officer department & unverified complaint
        async with AsyncSessionLocal() as db:
            off_user = (await db.scalars(select(User).where(User.email == "officer.test@civicsaathi.gov.in"))).first()
            off_obj = (await db.scalars(select(DepartmentOfficer).where(DepartmentOfficer.user_id == off_user.user_id))).first()
            valid_dept_id = off_obj.department_id if off_obj else 1

            unverified = (await db.scalars(select(Complaint).where(Complaint.status == ComplaintStatus.SUBMITTED))).first()
            assert unverified is not None, "No SUBMITTED complaint found for testing!"
            target_complaint_id = unverified.complaint_id

        # 2a. Test Officer Verification WITHOUT Provider -> Must yield CONFIRMED (NOT ASSIGNED)
        logger.info("\n2. TESTING VERIFICATION WITHOUT PROVIDER -> MUST BE 'CONFIRMED' (NOT 'ASSIGNED')...")
        verify_only_payload = {
            "wardId": 1,
            "priority": "HIGH",
            "departmentId": valid_dept_id,
            "verificationConfirmed": True,
            "notes": "Officer verified complaint details. Provider unassigned.",
        }

        resp_v1 = await client.post(f"/api/v1/complaints/{target_complaint_id}/assign", json=verify_only_payload, headers=headers)
        assert resp_v1.status_code == 200, f"Verification failed: {resp_v1.text}"
        data_v1 = resp_v1.json()["data"]
        logger.info("   - Status returned: %s", data_v1.get("status"))
        logger.info("   - Execution Provider ID: %s", data_v1.get("executionProviderId"))
        assert data_v1.get("status") == "CONFIRMED", f"Expected status 'CONFIRMED', got '{data_v1.get('status')}'"
        assert data_v1.get("status") != "ASSIGNED", "Status MUST NOT be 'ASSIGNED' when provider is missing!"
        logger.info("   [PASS] Verified complaint without provider properly set to CONFIRMED!")

        # 2b. Test Work Order Dispatch Rejection when Provider is Missing
        logger.info("\n3. TESTING WORK ORDER REJECTION FOR UNASSIGNED PROVIDER...")
        async with AsyncSessionLocal() as db:
            asgn_obj = (await db.scalars(select(Assignment).where(Assignment.complaint_id == target_complaint_id))).first()
            assignment_id = asgn_obj.assignment_id

        wo_rejected_payload = {
            "instructions": "Attempting work order creation without provider.",
        }
        resp_wo_rej = await client.post(f"/api/v1/assignments/{assignment_id}/work-orders", json=wo_rejected_payload, headers=headers)
        assert resp_wo_rej.status_code in (400, 422), f"Expected 400 rejection, got {resp_wo_rej.status_code}"
        logger.info("   - Server Rejection Response: %s", resp_wo_rej.json().get("error", {}).get("message"))
        logger.info("   [PASS] Work Order creation without provider properly rejected!")

        # 2c. Test Provider Assignment -> Transitions Status to ASSIGNED
        logger.info("\n4. TESTING PROVIDER ASSIGNMENT -> MUST TRANSITION TO 'ASSIGNED'...")
        # Get valid provider for department
        async with AsyncSessionLocal() as db:
            ep_obj = (await db.scalars(select(ExecutionProvider).where(
                (ExecutionProvider.department_id == valid_dept_id) | (ExecutionProvider.department_id.is_(None))
            ))).first()
            assert ep_obj is not None, "No execution provider found for department!"
            valid_ep_id = ep_obj.user_id

        assign_provider_payload = {
            "wardId": 1,
            "priority": "HIGH",
            "departmentId": valid_dept_id,
            "executionProviderId": valid_ep_id,
            "verificationConfirmed": True,
            "notes": "Assigning eligible Execution Provider.",
        }
        resp_v2 = await client.post(f"/api/v1/complaints/{target_complaint_id}/assign", json=assign_provider_payload, headers=headers)
        assert resp_v2.status_code == 200, f"Provider assignment failed: {resp_v2.text}"
        data_v2 = resp_v2.json()["data"]
        logger.info("   - Status returned: %s", data_v2.get("status"))
        logger.info("   - Execution Provider ID: %s", data_v2.get("executionProviderId"))
        logger.info("   - Contractor Name: %s", data_v2.get("contractorName"))
        assert data_v2.get("status") == "ASSIGNED", f"Expected status 'ASSIGNED', got '{data_v2.get('status')}'"
        assert data_v2.get("executionProviderId") == valid_ep_id, "Provider ID mismatch!"
        logger.info("   [PASS] Provider assignment correctly transitioned status to ASSIGNED!")

        # 2d. Test Work Order Dispatch -> Transitions Status to IN_PROGRESS
        logger.info("\n5. TESTING WORK ORDER CREATION -> TRANSITIONS TO 'IN_PROGRESS'...")
        wo_success_payload = {
            "instructions": "Proceed with ground field repair operations immediately.",
            "executionProviderId": valid_ep_id,
        }
        resp_wo_ok = await client.post(f"/api/v1/assignments/{assignment_id}/work-orders", json=wo_success_payload, headers=headers)
        assert resp_wo_ok.status_code in (200, 201), f"Work order creation failed: {resp_wo_ok.text}"
        wo_data = resp_wo_ok.json()["data"]
        logger.info("   - Work Order ID: %d", wo_data.get("workOrderId"))
        logger.info("   - Work Status: %s", wo_data.get("workStatus"))

        # Verify complaint status is now IN_PROGRESS
        async with AsyncSessionLocal() as db:
            updated_c = (await db.scalars(select(Complaint).where(Complaint.complaint_id == target_complaint_id))).first()
            logger.info("   - Final Complaint Status: %s", updated_c.status.value)
            assert updated_c.status == ComplaintStatus.IN_PROGRESS, f"Expected IN_PROGRESS, got {updated_c.status}"

        logger.info("   [PASS] Work order creation successfully transitioned complaint status to IN_PROGRESS!")

    logger.info("=" * 70)
    logger.info("COMPLAINT CASE FILE STATE MODEL CONSISTENCY VERIFICATION PASSED 100%!")
    logger.info("=" * 70)


if __name__ == "__main__":
    asyncio.run(run_state_model_consistency_verification())
