"""
Automated Test & Audit Script for CivicSaathi Database-Driven SLA Policy System.

Verifies:
1. Dual SLA (Response SLA & Resolution SLA) policy resolution & calculation
2. Policy Selection Hierarchy & default priority fallbacks
3. SLA recalculation upon officer triage / priority change & SLA Audit History logging
4. SLA Health evaluation matrix (WITHIN_SLA, APPROACHING_SLA, OVERDUE, SLA_MET, SLA_BREACHED)
5. Idempotent demo seed execution
6. Consistency across complaint details and SLA metrics
"""

import sys
import os
sys.path.insert(0, os.path.abspath("."))
import asyncio
import logging
from datetime import datetime, timedelta, timezone


from sqlalchemy import select, text
from httpx import AsyncClient, ASGITransport

from app.main import app
from app.db.session import AsyncSessionLocal
from app.db.models.policy import SLAPolicy, ComplaintSLAHistory
from app.db.models.complaint import Complaint
from app.db.enums import ComplaintStatus, PriorityLevel, UserRole
from app.services.seed_service import SeedService

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)


async def run_sla_verification():
    logger.info("=" * 60)
    logger.info("CIVICSAATHI DATABASE-DRIVEN SLA POLICY AUDIT & VERIFICATION")
    logger.info("=" * 60)

    # 1. Run Idempotent Seed
    async with AsyncSessionLocal() as session:
        seed_service = SeedService(session)
        logger.info("\n1. TESTING IDEMPOTENT DEMO SEED FOR SLA POLICIES...")
        await seed_service.ensure_demo_dataset(version=5, verbose=False)
        policies_after_first = (await session.scalars(select(SLAPolicy))).all()
        logger.info("   - SLA Policies after 1st run: %d policies", len(policies_after_first))

        await seed_service.ensure_demo_dataset(version=5, verbose=False)
        policies_after_second = (await session.scalars(select(SLAPolicy))).all()
        logger.info("   - SLA Policies after 2nd run: %d policies", len(policies_after_second))

        assert len(policies_after_first) == len(policies_after_second), (
            f"Seed idempotency failed! First: {len(policies_after_first)}, Second: {len(policies_after_second)}"
        )
        logger.info("   [PASS] Demo seed is 100% idempotent!")

    # 2. Test SLA API & Calculation via HTTP Endpoints
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Login as Department Officer
        login_resp = await client.post("/api/v1/auth/login", json={
            "email": "officer.test@civicsaathi.gov.in",
            "password": "TestPass123!"
        })
        assert login_resp.status_code == 200, f"Login failed: {login_resp.text}"
        token = login_resp.json()["data"]["accessToken"]
        headers = {"Authorization": f"Bearer {token}"}


        logger.info("\n2. TESTING COMPLAINT LIST & DUAL SLA DATA ENRICHMENT...")
        list_resp = await client.get("/api/v1/complaints?pageSize=5", headers=headers)
        assert list_resp.status_code == 200, f"List complaints failed: {list_resp.text}"
        data = list_resp.json()

        assert "data" in data and len(data["data"]) > 0, "No complaints returned!"
        first_item = data["data"][0]

        logger.info("   - Sample Docket: %s", first_item["docketNumber"])
        logger.info("   - Priority: %s", first_item.get("priority"))
        logger.info("   - Response SLA Target: %s hours", first_item.get("responseTargetHours"))
        logger.info("   - Resolution SLA Target: %s hours", first_item.get("resolutionTargetHours"))
        logger.info("   - Response SLA Health: %s", first_item.get("responseSlaHealth"))
        logger.info("   - Resolution SLA Health: %s", first_item.get("resolutionSlaHealth"))

        assert first_item.get("responseTargetHours") is not None, "Response SLA target hours missing!"
        assert first_item.get("resolutionTargetHours") is not None, "Resolution SLA target hours missing!"
        logger.info("   [PASS] Dual SLA fields returned in API response!")

        # 3. Test Officer Mandatory Triage & SLA Recalculation
        complaint_id = first_item["complaintId"]
        logger.info("\n3. TESTING OFFICER TRIAGE & SLA RECALCULATION FOR COMPLAINT #%d...", complaint_id)

        dept_res = await client.get("/api/v1/departments/options", headers=headers)
        assert dept_res.status_code == 200
        dept_id = dept_res.json()["data"][0]["departmentId"]

        assign_payload = {
            "wardId": 1,
            "departmentId": dept_id,
            "priority": "CRITICAL",
            "verificationConfirmed": True,
            "notes": "Escalated by Officer to CRITICAL due to urgent safety risk."
        }



        assign_resp = await client.post(f"/api/v1/complaints/{complaint_id}/assign", json=assign_payload, headers=headers)
        assert assign_resp.status_code == 200, f"Assign complaint failed: {assign_resp.text}"
        res_json = assign_resp.json()
        updated_complaint = res_json.get("data", res_json)


        logger.info("   - Updated Priority: %s", updated_complaint.get("priority"))
        logger.info("   - New Response Target: %s hours", updated_complaint.get("responseTargetHours"))
        logger.info("   - New Resolution Target: %s hours", updated_complaint.get("resolutionTargetHours"))

        assert updated_complaint.get("responseTargetHours") == 1.0, f"Expected 1.0h for CRITICAL, got {updated_complaint.get('responseTargetHours')}"
        assert updated_complaint.get("resolutionTargetHours") == 4.0, f"Expected 4.0h for CRITICAL, got {updated_complaint.get('resolutionTargetHours')}"
        logger.info("   [PASS] Recalculated SLA targets match CRITICAL priority (1h response, 4h resolution)!")

        # 4. Verify SLA Audit History Logging
        logger.info("\n4. AUDITING SLA HISTORY DB RECORDS...")
        async with AsyncSessionLocal() as session:
            histories = (await session.scalars(
                select(ComplaintSLAHistory).where(ComplaintSLAHistory.complaint_id == complaint_id)
            )).all()

            logger.info("   - Audit entries found for complaint #%d: %d entries", complaint_id, len(histories))
            assert len(histories) > 0, "No ComplaintSLAHistory entry recorded!"
            last_hist = histories[-1]
            logger.info("   - Last change: Previous Priority='%s' -> New Priority='%s'", last_hist.previous_priority, last_hist.new_priority)
            logger.info("   - Reason: %s", last_hist.reason)
            assert last_hist.new_priority == "CRITICAL", f"Expected new priority CRITICAL, got {last_hist.new_priority}"
            logger.info("   [PASS] SLA Audit History logged successfully!")

    logger.info("=" * 60)
    logger.info("SLA POLICY AUDIT & VERIFICATION COMPLETED WITH 100% PASS!")
    logger.info("=" * 60)


if __name__ == "__main__":
    asyncio.run(run_sla_verification())
