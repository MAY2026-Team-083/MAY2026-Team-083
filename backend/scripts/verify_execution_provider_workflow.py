import asyncio
import logging
import sys
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.config import settings
from app.db.session import AsyncSessionLocal

from app.services.seed_service import SeedService
from app.db.enums import UserRole, PriorityLevel, WorkStatus
from sqlalchemy import select, func
from app.db.models.user import ExecutionProvider, User
from app.db.models.assignment import Assignment
from app.db.models.work_order import WorkOrder
from app.db.models.complaint import Complaint

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


async def run_execution_provider_verification():
    logger.info("=" * 60)
    logger.info("CIVICSAATHI EXECUTION PROVIDER WORKFLOW VERIFICATION")
    logger.info("=" * 60)

    # 1. Test Seed Idempotency & Data Setup
    logger.info("\n1. TESTING SEED IDEMPOTENCY FOR EXECUTION PROVIDERS...")
    async with AsyncSessionLocal() as db:

        seeder = SeedService(db)
        await seeder.ensure_development_data(verbose=False)
        
        ep_count_1 = await db.scalar(select(func.count()).select_from(ExecutionProvider))
        
        # Second run for idempotency check
        await seeder.ensure_development_data(verbose=False)
        ep_count_2 = await db.scalar(select(func.count()).select_from(ExecutionProvider))
        
        logger.info("   - Execution Providers after 1st run: %d", ep_count_1)
        logger.info("   - Execution Providers after 2nd run: %d", ep_count_2)
        assert ep_count_1 == ep_count_2, f"Seed idempotency failure: {ep_count_1} != {ep_count_2}"
        logger.info("   [PASS] Seed is 100% idempotent!")

    # 2. Test API Endpoints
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

        # 2a. List Execution Providers filtered by Department
        logger.info("\n2. TESTING EXECUTION PROVIDER LISTING & DEPARTMENT FILTERING...")
        from app.db.models.department import Department
        from app.db.models.user import DepartmentOfficer
        async with AsyncSessionLocal() as db:
            off_user = (await db.scalars(select(User).where(User.email == "officer.test@civicsaathi.gov.in"))).first()
            off_obj = (await db.scalars(select(DepartmentOfficer).where(DepartmentOfficer.user_id == off_user.user_id))).first()
            valid_dept_id = off_obj.department_id if off_obj else 1

        providers_resp = await client.get(f"/api/v1/users/execution-providers?departmentId={valid_dept_id}", headers=headers)

        assert providers_resp.status_code == 200, f"List providers failed: {providers_resp.text}"
        providers = providers_resp.json()["data"]
        logger.info("   - Execution Providers for Department #%d: %d providers found", valid_dept_id, len(providers))
        assert len(providers) > 0, f"Expected at least 1 provider for Department #{valid_dept_id}"
        sample_provider = providers[0]
        logger.info("   - Sample Provider: %s (ID: %d, Type: %s)", sample_provider["organizationName"], sample_provider["userId"], sample_provider["providerType"])
        logger.info("   [PASS] Execution provider API filtering functional!")

        # 2b. Test Officer Verification & Provider Assignment
        logger.info("\n3. TESTING OFFICER VERIFICATION & PROVIDER ASSIGNMENT...")
        async with AsyncSessionLocal() as db:
            unverified = (await db.scalars(select(Complaint).where(Complaint.status == "SUBMITTED"))).first()
            if not unverified:
                unverified = (await db.scalars(select(Complaint))).first()
            complaint_id = unverified.complaint_id

        valid_provider_id = sample_provider["userId"]
        assign_payload = {
            "wardId": 1,
            "priority": "HIGH",
            "departmentId": valid_dept_id,
            "executionProviderId": valid_provider_id,
            "verificationConfirmed": True,
            "notes": "Officer verified ground situation and assigned Municipal Field Team.",
        }

        assign_resp = await client.post(f"/api/v1/complaints/{complaint_id}/assign", json=assign_payload, headers=headers)
        assert assign_resp.status_code == 200, f"Assign complaint failed: {assign_resp.text}"

        assigned_data = assign_resp.json()["data"]
        logger.info("   - Assigned Contractor/Provider: %s", assigned_data.get("contractorName"))
        logger.info("   - Provider Type: %s", assigned_data.get("providerType"))
        logger.info("   - Execution Provider ID: %s", assigned_data.get("executionProviderId"))
        assert assigned_data.get("executionProviderId") == valid_provider_id, "Execution provider ID mismatch!"
        logger.info("   [PASS] Officer assignment with provider succeeded!")

        # 2c. Test Cross-Department Provider Assignment Rejection
        logger.info("\n4. TESTING CROSS-DEPARTMENT PROVIDER REJECTION...")
        # Get a provider belonging to a different department
        async with AsyncSessionLocal() as db:
            other_ep = (await db.scalars(select(ExecutionProvider).where(ExecutionProvider.department_id != valid_dept_id))).first()

        if other_ep:
            invalid_payload = {
                "wardId": 1,
                "priority": "HIGH",
                "departmentId": valid_dept_id,
                "executionProviderId": other_ep.user_id,
                "verificationConfirmed": True,
                "notes": "Testing invalid cross-department assignment",
            }
            invalid_resp = await client.post(f"/api/v1/complaints/{complaint_id}/assign", json=invalid_payload, headers=headers)
            assert invalid_resp.status_code in (400, 422), f"Expected 400 rejection, got {invalid_resp.status_code}"
            logger.info("   - Server response: %s", invalid_resp.json().get("message"))
            logger.info("   [PASS] Cross-department provider assignment correctly rejected!")


        # 2d. Test Work Order Dispatch with Assigned Provider
        logger.info("\n5. TESTING WORK ORDER CREATION & DISPATCH...")
        async with AsyncSessionLocal() as db:

            asgn = (await db.scalars(select(Assignment).where(Assignment.complaint_id == complaint_id))).first()
            assignment_id = asgn.assignment_id

        wo_payload = {
            "instructions": "Execute urgent patch repair and resurface asphalt layer.",
            "executionProviderId": valid_provider_id,
        }
        wo_resp = await client.post(f"/api/v1/assignments/{assignment_id}/work-orders", json=wo_payload, headers=headers)

        assert wo_resp.status_code in (200, 201), f"Create work order failed: {wo_resp.text}"
        wo_data = wo_resp.json()["data"]
        logger.info("   - Work Order ID: %d", wo_data.get("workOrderId"))
        logger.info("   - Work Order Provider ID: %d", wo_data.get("executionProviderId"))
        logger.info("   - Work Order Status: %s", wo_data.get("workStatus"))
        assert wo_data.get("executionProviderId") == valid_provider_id, "Work order provider mismatch!"
        logger.info("   [PASS] Work Order successfully created & dispatched to Execution Provider!")

    logger.info("=" * 60)
    logger.info("EXECUTION PROVIDER WORKFLOW VERIFICATION COMPLETED WITH 100% PASS!")
    logger.info("=" * 60)


if __name__ == "__main__":
    asyncio.run(run_execution_provider_verification())
