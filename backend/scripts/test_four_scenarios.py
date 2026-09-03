import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.session import AsyncSessionLocal
from app.db.models.user import User
from app.core.security import create_access_token
from sqlalchemy import select

async def test_scenarios():
    print("=" * 100)
    print("TESTING 4 TAXONOMY & OPERATIONAL TEMPLATE SCENARIOS VIA API")
    print("=" * 100)

    async with AsyncSessionLocal() as db:
        officer = await db.scalar(select(User).where(User.email == "officer.test@civicsaathi.gov.in"))
        assert officer is not None
        officer_user_id = officer.user_id
        officer_role = officer.role.value

    token, _ = create_access_token(user_id=officer_user_id, role=officer_role, session_id="scenario_test")
    headers = {"Authorization": f"Bearer {token}"}

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        # Fetch all issue types to get IDs
        cats_res = await ac.get("/api/v1/categories", headers=headers)
        cats = cats_res.json()["data"]

        cat_map = {c["categoryName"]: c["categoryId"] for c in cats}

        # Scenario A: Pothole / Road Surface Crater
        road_cat_id = cat_map["Roads & Infrastructure"]
        issues_res = await ac.get(f"/api/v1/categories/{road_cat_id}/issue-types", headers=headers)
        pothole_issue = next(i for i in issues_res.json()["data"] if "Pothole" in i["issueName"])
        
        tmpls_a = (await ac.get(f"/api/v1/work-orders/operational-templates?issueTypeId={pothole_issue['issueTypeId']}&categoryId={road_cat_id}", headers=headers)).json()["data"]
        print(f"\nSCENARIO A: Pothole / Road Surface Crater (Category: Roads & Infrastructure)")
        print(f"  Templates returned: {len(tmpls_a)}")
        for t in tmpls_a:
            print(f"    - [{t['templateCode']}] {t['title']} ({t['executionDurationHours']}h target)")
        assert len(tmpls_a) == 2, f"Expected 2 templates for Pothole, got {len(tmpls_a)}"
        print("  [PASS] Scenario A verified 2 distinct operational templates!")

        # Scenario B: Municipal Ward Office Maintenance
        civic_cat_id = cat_map["Civic Buildings & Public Amenities"]
        civic_issues = (await ac.get(f"/api/v1/categories/{civic_cat_id}/issue-types", headers=headers)).json()["data"]
        ward_issue = next(i for i in civic_issues if "Ward Office" in i["issueName"])
        
        tmpls_b = (await ac.get(f"/api/v1/work-orders/operational-templates?issueTypeId={ward_issue['issueTypeId']}&categoryId={civic_cat_id}", headers=headers)).json()["data"]
        print(f"\nSCENARIO B: Municipal Ward Office Maintenance (Category: Civic Buildings & Public Amenities)")
        print(f"  Templates returned: {len(tmpls_b)}")
        for t in tmpls_b:
            print(f"    - [{t['templateCode']}] {t['title']} ({t['executionDurationHours']}h target)")
        assert len(tmpls_b) == 1, f"Expected 1 template for Ward Office, got {len(tmpls_b)}"
        print("  [PASS] Scenario B verified 1 operational template!")

        # Scenario C: Clean Water Pipeline Leakage
        water_cat_id = cat_map["Water Supply & Drainage"]
        water_issues = (await ac.get(f"/api/v1/categories/{water_cat_id}/issue-types", headers=headers)).json()["data"]
        leak_issue = next(i for i in water_issues if "Pipeline Leakage" in i["issueName"])
        
        tmpls_c = (await ac.get(f"/api/v1/work-orders/operational-templates?issueTypeId={leak_issue['issueTypeId']}&categoryId={water_cat_id}", headers=headers)).json()["data"]
        print(f"\nSCENARIO C: Clean Water Pipeline Leakage (Category: Water Supply & Drainage)")
        print(f"  Templates returned: {len(tmpls_c)}")
        for t in tmpls_c:
            print(f"    - [{t['templateCode']}] {t['title']} ({t['executionDurationHours']}h target)")
        assert len(tmpls_c) == 2, f"Expected 2 templates for Water Leakage, got {len(tmpls_c)}"
        print("  [PASS] Scenario C verified 2 distinct operational templates!")

        # Scenario D: Dark Streetlight / Lamp Failure (Electrical & Energy Department)
        elec_cat_id = cat_map["Electricity & Streetlighting"]
        elec_issues = (await ac.get(f"/api/v1/categories/{elec_cat_id}/issue-types", headers=headers)).json()["data"]
        light_issue = next(i for i in elec_issues if "Dark Streetlight" in i["issueName"])
        
        tmpls_d = (await ac.get(f"/api/v1/work-orders/operational-templates?issueTypeId={light_issue['issueTypeId']}&categoryId={elec_cat_id}", headers=headers)).json()["data"]
        print(f"\nSCENARIO D: Dark Streetlight / Lamp Failure (Category: Electricity & Streetlighting)")
        print(f"  Templates returned: {len(tmpls_d)}")
        for t in tmpls_d:
            print(f"    - [{t['templateCode']}] {t['title']} ({t['executionDurationHours']}h target)")
        assert len(tmpls_d) == 1, f"Expected 1 template for Streetlight, got {len(tmpls_d)}"
        print("  [PASS] Scenario D verified 1 operational template!")

    print("\n" + "=" * 100)
    print("ALL 4 SCENARIOS TESTED AND PASSED 100% PERFECTLY!")
    print("=" * 100)

if __name__ == "__main__":
    asyncio.run(test_scenarios())
