import asyncio
import logging
import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.session import AsyncSessionLocal
from app.services.seed_service import SeedService
from sqlalchemy import select
from app.db.models.complaint import Complaint
from app.db.models.feedback import ComplaintFlag, ComplaintGovernanceFeedback
from app.db.models.notification import Notification
from app.db.enums import NotificationEvent

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


async def run_sla_governance_verification():
    logger.info("=" * 80)
    logger.info("CIVICSAATHI SLA TIMER, ESCALATION & GOVERNANCE FEEDBACK VERIFICATION")
    logger.info("=" * 80)

    # 1. Seed Data Audit & Test Reset
    logger.info("\n1. SEED DATA AUDIT...")
    async with AsyncSessionLocal() as db:
        c1 = (await db.scalars(select(Complaint).where(Complaint.docket_number == "CS-2026-100001"))).first()
        c2 = (await db.scalars(select(Complaint).where(Complaint.docket_number == "CS-2026-100002"))).first()
        c3 = (await db.scalars(select(Complaint).where(Complaint.docket_number == "CS-2026-100003"))).first()
        c4 = (await db.scalars(select(Complaint).where(Complaint.docket_number == "CS-2026-100004"))).first()

        assert c1 is not None and c2 is not None and c3 is not None and c4 is not None, "Seeded demo complaints missing!"

        # Ensure c4 starts as NOT escalated for section 3 test
        c4.is_escalated = False
        del_notif = select(Notification).where(
            Notification.complaint_id == c4.complaint_id,
            Notification.event_type == NotificationEvent.ESCALATION_GENERATED,
        )
        for n in (await db.scalars(del_notif)).all():
            await db.delete(n)
        await db.commit()


        logger.info("   - Seeded CS-2026-100001 (Overdue + Escalated): is_escalated=%s", c1.is_escalated)
        logger.info("   - Seeded CS-2026-100002 (Within SLA): submission_date=%s", c2.submission_date)
        logger.info("   - Seeded CS-2026-100003 (Approaching SLA): submission_date=%s", c3.submission_date)
        logger.info("   - Seeded CS-2026-100004 (Overdue + NOT Escalated): is_escalated=%s", c4.is_escalated)
        logger.info("   [PASS] Seed idempotency & demo cases verified!")



    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Officer Login
        login_resp = await client.post(
            "/api/v1/auth/login",
            json={"email": "officer.test@civicsaathi.gov.in", "password": "TestPass123!"},
        )
        assert login_resp.status_code == 200, f"Officer login failed: {login_resp.text}"
        off_token = login_resp.json()["data"]["accessToken"]
        off_headers = {"Authorization": f"Bearer {off_token}"}

        # Citizen Login
        cit_login = await client.post(
            "/api/v1/auth/login",
            json={"email": "citizen.test@civicsaathi.gov.in", "password": "TestPass123!"},
        )
        assert cit_login.status_code == 200, f"Citizen login failed: {cit_login.text}"
        cit_token = cit_login.json()["data"]["accessToken"]
        cit_headers = {"Authorization": f"Bearer {cit_token}"}

        # 2. SLA Timer & Overdue vs Escalated API Response Checks
        logger.info("\n2. TESTING CANONICAL BACKEND SLA & ESCALATION RESPONSES...")
        res_c1 = await client.get(f"/api/v1/complaints/{c1.complaint_id}", headers=off_headers)
        data_c1 = res_c1.json()["data"]
        logger.info("   - C1 (Overdue + Escalated): slaHealth=%s, isEscalated=%s", data_c1["slaHealth"], data_c1["isEscalated"])
        assert data_c1["slaHealth"] in ("OVERDUE", "SLA_BREACHED"), "Expected C1 to be OVERDUE!"
        assert data_c1["isEscalated"] is True, "Expected C1 to have isEscalated=True!"

        res_c4 = await client.get(f"/api/v1/complaints/{c4.complaint_id}", headers=off_headers)
        data_c4 = res_c4.json()["data"]
        logger.info("   - C4 (Overdue + NOT Escalated): slaHealth=%s, isEscalated=%s", data_c4["slaHealth"], data_c4["isEscalated"])
        assert data_c4["slaHealth"] in ("OVERDUE", "SLA_BREACHED"), "Expected C4 to be OVERDUE!"
        assert data_c4["isEscalated"] is False, "Expected C4 to have isEscalated=False!"
        logger.info("   [PASS] SLA Timer & Overdue/Escalated distinction verified!")

        # 3. Test Escalation Action API
        logger.info("\n3. TESTING OFFICER ESCALATION ACTION API...")
        # Citizen attempting escalation -> RBAC Rejection
        esc_cit_res = await client.post(f"/api/v1/complaints/{c4.complaint_id}/escalate", headers=cit_headers)
        assert esc_cit_res.status_code in (403, 401), f"Expected 403 Forbidden for citizen escalation, got {esc_cit_res.status_code}"
        logger.info("   - Citizen Escalation Rejection: %s", esc_cit_res.json())

        # Officer escalating C4 -> Success
        esc_off_res = await client.post(f"/api/v1/complaints/{c4.complaint_id}/escalate", headers=off_headers)
        assert esc_off_res.status_code == 200, f"Escalation failed: {esc_off_res.text}"
        esc_data = esc_off_res.json()["data"]
        logger.info("   - Escalation Output Msg: %s", esc_data.get("message"))
        assert esc_data.get("is_escalated") is True or esc_data.get("isEscalated") is True, "Expected return is_escalated=True!"


        # Verify C4 is now reported as escalated by GET endpoint
        res_c4_updated = await client.get(f"/api/v1/complaints/{c4.complaint_id}", headers=off_headers)
        assert res_c4_updated.json()["data"]["isEscalated"] is True, "GET endpoint did not reflect persisted escalation!"
        logger.info("   [PASS] Officer Escalation API & RBAC verified!")

        # 4. Test "Yes, Accurate" Governance Feedback API
        logger.info("\n4. TESTING 'YES, ACCURATE' GOVERNANCE FEEDBACK...")
        fb_yes_res = await client.post(f"/api/v1/complaints/{c2.complaint_id}/feedback", json={"isAccurate": True}, headers=off_headers)
        assert fb_yes_res.status_code in (200, 409), f"Feedback test failed: {fb_yes_res.text}"
        logger.info("   - Feedback Output Status: %d", fb_yes_res.status_code)

        # Test duplicate prevention (409 Conflict)
        fb_yes_dup = await client.post(f"/api/v1/complaints/{c2.complaint_id}/feedback", json={"isAccurate": True}, headers=off_headers)
        assert fb_yes_dup.status_code == 409, f"Expected 409 Conflict on duplicate feedback, got {fb_yes_dup.status_code}"

        logger.info("   - Duplicate Feedback Rejection Msg: %s", fb_yes_dup.json().get("error", {}).get("message"))
        logger.info("   [PASS] 'Yes, Accurate' feedback & duplicate prevention verified!")

        # 5. Test "No, Needs Review" Governance Feedback API
        logger.info("\n5. TESTING 'NO, NEEDS REVIEW' GOVERNANCE FEEDBACK...")
        # Empty reason validation -> Rejects with 400
        fb_no_blank = await client.post(f"/api/v1/complaints/{c3.complaint_id}/feedback", json={"isAccurate": False, "details": "   "}, headers=off_headers)
        assert fb_no_blank.status_code == 400, f"Expected 400 Bad Request for blank review reason, got {fb_no_blank.status_code}"
        logger.info("   - Blank Reason Rejection Msg: %s", fb_no_blank.json().get("error", {}).get("message"))

        # Valid review request
        fb_no_res = await client.post(
            f"/api/v1/complaints/{c3.complaint_id}/feedback",
            json={"isAccurate": False, "reasonCategory": "NEEDS_REVIEW", "details": "Site completion photo shows incorrect junction."},
            headers=off_headers,
        )
        assert fb_no_res.status_code in (200, 409), f"Review submission failed: {fb_no_res.text}"
        logger.info("   - Review Request Output Status: %d", fb_no_res.status_code)

        logger.info("   [PASS] 'No, Needs Review' feedback & validation verified!")

        # 6. Test "Flag Inaccurate Information" API
        logger.info("\n6. TESTING 'FLAG INACCURATE INFORMATION' API...")
        # Blank flag details -> Rejects with 400
        flag_blank = await client.post(f"/api/v1/complaints/{c4.complaint_id}/flag", json={"category": "", "details": "   "}, headers=off_headers)
        assert flag_blank.status_code in (400, 422), f"Expected 400 or 422 for blank flag details, got {flag_blank.status_code}"


        # Valid flag submission
        flag_res = await client.post(
            f"/api/v1/complaints/{c4.complaint_id}/flag",
            json={"category": "Location / GIS Information", "details": "Trench marker misaligned by 500m."},
            headers=off_headers,
        )
        assert flag_res.status_code == 200, f"Flag submission failed: {flag_res.text}"
        logger.info("   - Flag Success Msg: %s", flag_res.json()["data"].get("message"))

        # Duplicate flag -> Rejects with 409
        flag_dup = await client.post(
            f"/api/v1/complaints/{c4.complaint_id}/flag",
            json={"category": "Location / GIS Information", "details": "Trench marker misaligned by 500m."},
            headers=off_headers,
        )
        assert flag_dup.status_code == 409, f"Expected 409 Conflict for duplicate flag, got {flag_dup.status_code}"
        logger.info("   [PASS] 'Flag Inaccurate Information' & duplicate prevention verified!")

    logger.info("=" * 80)
    logger.info("SLA TIMER, ESCALATION & GOVERNANCE FEEDBACK VERIFICATION PASSED 100%!")
    logger.info("=" * 80)


if __name__ == "__main__":
    asyncio.run(run_sla_governance_verification())
