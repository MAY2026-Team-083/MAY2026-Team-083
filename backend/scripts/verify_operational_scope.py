import asyncio
import sys
from datetime import datetime, timedelta
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

import httpx
from app.main import app

async def verify_operational_scope_and_directives():
    print("============================================================")
    print("CIVICSAATHI DYNAMIC OPERATIONAL TEMPLATES & DIRECTIVES AUDIT")
    print("============================================================")

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Login as Officer
        login_res = await client.post("/api/v1/auth/login", json={
            "email": "officer.test@civicsaathi.gov.in",
            "password": "TestPass123!"
        })
        assert login_res.status_code == 200, f"Officer login failed: {login_res.text}"
        token = login_res.json()["data"]["accessToken"]
        headers = {"Authorization": f"Bearer {token}"}

        # 2. Fetch Operational Templates for Roads & Transport Department
        roads_tmpls_res = await client.get("/api/v1/work-orders/operational-templates?departmentName=Roads%20%26%20Transport%20Department", headers=headers)
        assert roads_tmpls_res.status_code == 200
        roads_tmpls = roads_tmpls_res.json()["data"]

        print(f"\n1. ROADS & TRANSPORT OPERATIONAL TEMPLATES ({len(roads_tmpls)} returned):")
        for t in roads_tmpls:
            print(f"   - [{t['templateId']}] {t['title']} | Dept: {t['departmentName']} | SLA: {t['executionDurationHours']}h")
            assert "Roads" in t["departmentName"], f"Template {t['title']} does not belong to Roads Department!"
            assert any(k in t["directives"].lower() for k in ["asphalt", "pothole", "macadam", "road", "curb"]), f"Directives for {t['title']} are invalid for Roads!"

        print("   [PASS] Operational templates strictly filtered by Department context!")

        # 3. Fetch Operational Templates for Water Supply Board
        water_tmpls_res = await client.get("/api/v1/work-orders/operational-templates?departmentName=Water%20Supply%20%26%20Sewerage%20Board", headers=headers)
        assert water_tmpls_res.status_code == 200
        water_tmpls = water_tmpls_res.json()["data"]

        print(f"\n2. WATER SUPPLY OPERATIONAL TEMPLATES ({len(water_tmpls)} returned):")
        for t in water_tmpls:
            print(f"   - [{t['templateId']}] {t['title']} | Dept: {t['departmentName']} | SLA: {t['executionDurationHours']}h")
            assert "Water" in t["departmentName"], f"Template {t['title']} does not belong to Water Department!"
            assert any(k in t["directives"].lower() for k in ["valve", "pipe", "sewer", "jetting", "water"]), f"Directives for {t['title']} are invalid for Water!"

        print("   [PASS] Water operational templates strictly filtered by Department context!")

        # 4. Create and verify a fresh complaint for officer department to test work order creation validation
        cit_login_res = await client.post("/api/v1/auth/login", json={
            "email": "citizen.test@civicsaathi.gov.in",
            "password": "TestPass123!"
        })
        cit_token = cit_login_res.json()["data"]["accessToken"]
        cit_headers = {"Authorization": f"Bearer {cit_token}"}

        categories_res = await client.get("/api/v1/categories", headers=cit_headers)
        cat_id = categories_res.json()["data"][0]["categoryId"]
        issues_res = await client.get(f"/api/v1/categories/{cat_id}/issue-types", headers=cit_headers)
        issue_id = issues_res.json()["data"][0]["issueTypeId"]

        create_comp_res = await client.post("/api/v1/complaints", json={
            "title": "Road Repair Directive Validation Test",
            "description": "Validation test for operational directives and SLA dates.",
            "categoryId": cat_id,
            "issueTypeId": issue_id,
            "location": {
                "address": "Sector 4 Main Road, Ward 1",
                "latitude": 12.9716,
                "longitude": 77.5946,
                "isGpsCaptured": True,
            },
        }, headers=cit_headers)
        assert create_comp_res.status_code == 201, f"Complaint creation failed: {create_comp_res.text}"
        comp_id = create_comp_res.json()["data"]["complaintId"]




        wards_res = await client.get("/api/v1/locations/wards", headers=headers)
        ward_id = wards_res.json()["data"][0]["wardId"]
        depts_res = await client.get("/api/v1/departments/options", headers=headers)
        depts = depts_res.json()["data"]
        roads_dept_id = next(d["departmentId"] for d in depts if "Roads" in d["departmentName"])

        assign_res = await client.post(f"/api/v1/complaints/{comp_id}/assign", json={
            "wardId": ward_id,
            "priority": "HIGH",
            "departmentId": roads_dept_id,
            "verificationConfirmed": True,
            "notes": "Verified for directive validation."
        }, headers=headers)
        assignment_id = assign_res.json()["data"]["assignmentId"]



        prov_res = await client.get(f"/api/v1/users/execution-providers?departmentId={roads_dept_id}", headers=headers)
        prov_id = prov_res.json()["data"][0]["userId"]

        # 5. Test Backend Validation against Empty Instructions
        print(f"\n3. TESTING BACKEND SERVER-SIDE VALIDATION AGAINST EMPTY DIRECTIVES (Assignment #{assignment_id}, Provider #{prov_id}):")
        now = datetime.now()
        in_24h = now + timedelta(hours=24)

        print(f"   [DEBUG] Calling work order create on Assignment #{assignment_id} with Provider #{prov_id}...")
        bad_instructions_res = await client.post(f"/api/v1/assignments/{assignment_id}/work-orders", json={
            "executionProviderId": prov_id,
            "scheduledDate": now.isoformat(),
            "completionDeadline": in_24h.isoformat(),
            "instructions": "   ",
        }, headers=headers)
        print(f"   [DEBUG] Response Status: {bad_instructions_res.status_code} | Text: {bad_instructions_res.text}")
        assert bad_instructions_res.status_code == 400, f"Expected 400 for empty instructions, got {bad_instructions_res.status_code}: {bad_instructions_res.text}"
        print("   [PASS] Backend rejected empty/whitespace-only operational directives (HTTP 400 Bad Request)!")

        # 6. Test Backend Validation against Invalid Deadline (deadline <= scheduledDate)
        print("\n4. TESTING BACKEND SERVER-SIDE VALIDATION AGAINST INVALID DEADLINE (deadline <= scheduledDate):")
        invalid_deadline_res = await client.post(f"/api/v1/assignments/{assignment_id}/work-orders", json={
            "executionProviderId": prov_id,
            "scheduledDate": in_24h.isoformat(),
            "completionDeadline": now.isoformat(),
            "instructions": "Excavate pothole base and apply hot-mix asphalt.",
        }, headers=headers)
        assert invalid_deadline_res.status_code == 400, f"Expected 400 for deadline before start date, got {invalid_deadline_res.status_code}: {invalid_deadline_res.text}"
        print("   [PASS] Backend rejected completion deadline before scheduled start date (HTTP 400 Bad Request)!")




    print("\n============================================================")
    print("OPERATIONAL SCOPE & DIRECTIVES AUDIT PASSED 100%!")
    print("============================================================")

if __name__ == "__main__":
    asyncio.run(verify_operational_scope_and_directives())
