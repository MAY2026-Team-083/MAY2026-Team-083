import asyncio
import os
import sys

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.session import AsyncSessionLocal
from app.services.seed_service import SeedService
from app.db.models.operational_template import OperationalTemplate
from app.db.models.user import ExecutionProvider, DepartmentOfficer, User
from app.db.models.complaint import ComplaintCategory, ComplaintIssueType, Complaint
from app.db.models.assignment import Assignment
from app.core.security import create_access_token
from sqlalchemy import select


async def main():
    print("=" * 60)
    print("AUDITING SUB-ISSUE TAXONOMY OPERATIONAL TEMPLATES & RULES")
    print("=" * 60)

    async with AsyncSessionLocal() as db:
        # 1. Run seed service
        seeder = SeedService(db)
        await seeder.ensure_development_data(verbose=False)

        # 2. Verify Operational Templates in DB
        op_templates = (await db.execute(select(OperationalTemplate))).scalars().all()
        print(f"\n1. TOTAL OPERATIONAL TEMPLATES IN DB: {len(op_templates)}")
        for t in op_templates:
            print(f"   - ID #{t.template_id} [{t.template_code}] {t.title}")
        assert len(op_templates) >= 15, f"Expected at least 15 seeded operational templates, got {len(op_templates)}"


        # Check coverage across departments
        dept_codes = set(t.template_code.split("-")[1] for t in op_templates)
        print(f"   Template Department Prefixes Covered: {sorted(list(dept_codes))}")
        assert {"ROAD", "WATER", "SAN", "ELEC", "HORT"}.issubset(dept_codes), "Missing department templates!"
        print("   [PASS] Operational templates relationally seeded across all departments!")

        # 3. Test API Lookup for 3 distinct citizen issue types
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            # Login as test officer
            officer_user = await db.scalar(select(User).where(User.email == "officer.test@civicsaathi.gov.in"))
            assert officer_user is not None, "Test officer user not found"
            token, _ = create_access_token(user_id=officer_user.user_id, role=officer_user.role.value, session_id="test_session")
            headers = {"Authorization": f"Bearer {token}"}


            # A. Test Road Pothole Complaint Operational Templates Lookup
            road_issue = await db.scalar(
                select(ComplaintIssueType).where(ComplaintIssueType.issue_name == "Pothole / Road Surface Crater")
            )
            assert road_issue is not None, "Road Pothole issue type missing"

            res_road = await ac.get(
                f"/api/v1/work-orders/operational-templates?issueTypeId={road_issue.issue_type_id}",
                headers=headers
            )
            assert res_road.status_code == 200, f"Failed road tmpl lookup: {res_road.text}"
            road_tmpl_data = res_road.json()["data"]
            print(f"\n2. ROAD POTHOLE ISSUE TYPE (#{road_issue.issue_type_id}) TEMPLATES RETURNED: {len(road_tmpl_data)}")
            for t in road_tmpl_data:
                print(f"   - [{t['templateCode']}] {t['title']} | Target: {t['executionDurationHours']}h")
            assert len(road_tmpl_data) == 2, f"Expected 2 road templates, got {len(road_tmpl_data)}"
            assert all(t["departmentName"] == "Roads & Transport Department" for t in road_tmpl_data)
            print("   [PASS] Road Pothole sub-issue returned exact matching road templates!")

            # B. Test Water Pipeline Leak Complaint Operational Templates Lookup
            water_issue = await db.scalar(
                select(ComplaintIssueType).where(ComplaintIssueType.issue_name == "Clean Water Pipeline Leakage")
            )
            assert water_issue is not None, "Water Pipeline Leak issue type missing"

            res_water = await ac.get(
                f"/api/v1/work-orders/operational-templates?issueTypeId={water_issue.issue_type_id}",
                headers=headers
            )
            assert res_water.status_code == 200, f"Failed water tmpl lookup: {res_water.text}"
            water_tmpl_data = res_water.json()["data"]
            print(f"\n3. WATER PIPELINE LEAK ISSUE TYPE (#{water_issue.issue_type_id}) TEMPLATES RETURNED: {len(water_tmpl_data)}")
            for t in water_tmpl_data:
                print(f"   - [{t['templateCode']}] {t['title']} | Target: {t['executionDurationHours']}h")
            assert len(water_tmpl_data) == 2, f"Expected 2 water templates, got {len(water_tmpl_data)}"
            assert all(t["departmentName"] == "Water Supply & Sewerage Board" for t in water_tmpl_data)
            print("   [PASS] Water sub-issue returned water templates without mixing road or electric templates!")

            # C. Test Streetlight LED Complaint Operational Templates Lookup
            elec_issue = await db.scalar(
                select(ComplaintIssueType).where(ComplaintIssueType.issue_name == "Dark Streetlight / Lamp Failure")
            )

            assert elec_issue is not None, "Streetlight issue type missing"

            res_elec = await ac.get(
                f"/api/v1/work-orders/operational-templates?issueTypeId={elec_issue.issue_type_id}",
                headers=headers
            )
            assert res_elec.status_code == 200, f"Failed elec tmpl lookup: {res_elec.text}"
            elec_tmpl_data = res_elec.json()["data"]
            print(f"\n4. STREETLIGHT ISSUE TYPE (#{elec_issue.issue_type_id}) TEMPLATES RETURNED: {len(elec_tmpl_data)}")
            for t in elec_tmpl_data:
                print(f"   - [{t['templateCode']}] {t['title']} | Target: {t['executionDurationHours']}h")
            assert len(elec_tmpl_data) == 1, f"Expected 1 elec template, got {len(elec_tmpl_data)}"
            assert elec_tmpl_data[0]["departmentName"] == "Electrical & Energy Department"
            print("   [PASS] Electricity sub-issue returned electricity templates strictly!")

            # 4. Test Rule 2: Server-Side Incompatible Provider Rejection
            # Find an active assignment for Roads Department
            road_asgn = (await db.execute(
                select(Assignment).join(Complaint).where(Complaint.category_id == road_issue.category_id)
            )).scalars().first()
            assert road_asgn is not None, "Road assignment not found"

            # Find a Water Execution Provider
            water_provider = (await db.execute(
                select(ExecutionProvider).where(ExecutionProvider.department_id != road_asgn.department_id)
            )).scalars().first()
            assert water_provider is not None, "Water provider not found"

            print(f"\n5. TESTING SERVER-SIDE REJECTION OF INCOMPATIBLE PROVIDER:")
            print(f"   Attempting to assign Water Provider #{water_provider.user_id} to Road Assignment #{road_asgn.assignment_id}...")

            res_bad_dispatch = await ac.post(
                f"/api/v1/assignments/{road_asgn.assignment_id}/work-orders",
                headers=headers,
                json={
                    "executionProviderId": water_provider.user_id,
                    "scheduledDate": "2026-09-01T09:00:00",
                    "completionDeadline": "2026-09-02T09:00:00",
                    "instructions": "Test incompatible assignment rejection",
                }
            )
            print(f"   Backend Response Status: {res_bad_dispatch.status_code}")
            print(f"   Backend Response Body: {res_bad_dispatch.text}")
            assert res_bad_dispatch.status_code == 400, "Backend failed to reject incompatible provider!"
            print("   [PASS] Backend strictly rejected incompatible execution provider assignment (HTTP 400 Bad Request)!")

    print("=" * 60)
    print("ALL SUB-ISSUE TAXONOMY AUDITS PASSED 100% PERFECTLY!")
    print("=" * 60)


if __name__ == "__main__":
    asyncio.run(main())
