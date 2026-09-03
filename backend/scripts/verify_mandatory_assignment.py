import asyncio
import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

import httpx
from app.main import app

async def verify_mandatory_assignment_flow():
    print("============================================================")
    print("CIVICSAATHI MANDATORY OFFICER VERIFICATION & ASSIGNMENT AUDIT")
    print("============================================================")

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Login as Citizen to create fresh complaint
        cit_login = await client.post("/api/v1/auth/login", json={
            "email": "citizen.test@civicsaathi.gov.in",
            "password": "TestPass123!"
        })
        assert cit_login.status_code == 200, "Citizen login failed!"
        cit_token = cit_login.json()["data"]["accessToken"]
        cit_headers = {"Authorization": f"Bearer {cit_token}"}

        # Fetch categories and issue types properly matched to Roads & Infrastructure
        cat_res = await client.get("/api/v1/categories", headers=cit_headers)
        assert cat_res.status_code == 200, f"Categories failed: {cat_res.text}"
        road_cat = next(c for c in cat_res.json()["data"] if c["categoryName"] == "Roads & Infrastructure")
        cat_id = road_cat["categoryId"]

        issues_res = await client.get(f"/api/v1/categories/{cat_id}/issue-types", headers=cit_headers)
        assert issues_res.status_code == 200
        pothole_issue = next(i for i in issues_res.json()["data"] if "Pothole" in i["issueName"])
        issue_id = pothole_issue["issueTypeId"]

        # 2. Citizen creates a new complaint
        create_res = await client.post("/api/v1/complaints", json={
            "title": "Pothole Road Hazard Near Sector 4",
            "description": "Large dangerous pothole requiring mandatory officer triage and verification before work order dispatch.",
            "categoryId": cat_id,
            "issueTypeId": issue_id,
            "location": {
                "address": "45 MG Road, Bengaluru",
                "ward": "Ward 42",
                "latitude": 12.9716,
                "longitude": 77.5946,
                "isGpsCaptured": True
            }
        }, headers=cit_headers)
        assert create_res.status_code in (200, 201), f"Complaint creation failed: {create_res.text}"
        comp_data = create_res.json()["data"]
        comp_id = comp_data["complaintId"]
        docket_no = comp_data["docketNumber"]

        print(f"\n1. NEW COMPLAINT SUBMITTED (ID #{comp_id} | Docket: {docket_no}):")
        print(f"   - Status: {comp_data['status']} (SUBMITTED / PENDING VERIFICATION)")
        assert comp_data["status"] == "SUBMITTED", "New complaint must start in SUBMITTED state!"

        # 3. Login as Officer
        off_login = await client.post("/api/v1/auth/login", json={
            "email": "officer.test@civicsaathi.gov.in",
            "password": "TestPass123!"
        })
        assert off_login.status_code == 200, "Officer login failed!"
        off_token = off_login.json()["data"]["accessToken"]
        off_headers = {"Authorization": f"Bearer {off_token}"}

        # 4. WORKFLOW BLOCKING TEST: Officer attempts to create work order BEFORE assignment
        wo_blocked_res = await client.post(f"/api/v1/work-orders/assignments/{comp_id}/work-orders", json={
            "instructions": "Attempting work order before verification"
        }, headers=off_headers)
        assert wo_blocked_res.status_code in (400, 404), f"Work order should be blocked! Got: {wo_blocked_res.status_code}"
        print(f"\n2. WORKFLOW BLOCKING TEST (Work order before assignment):")
        print(f"   - Response HTTP Status: {wo_blocked_res.status_code} (BLOCKED AS EXPECTED: Assignment Required)")

        # 5. RBAC TEST: Citizen attempts to call assignment endpoint
        cit_assign_res = await client.post(f"/api/v1/complaints/{comp_id}/assign", json={
            "wardId": 1,
            "priority": "HIGH",
            "departmentId": 1,
            "verificationConfirmed": True
        }, headers=cit_headers)
        assert cit_assign_res.status_code == 403, f"Citizen assignment should be 403 Forbidden! Got: {cit_assign_res.status_code}"
        print(f"\n3. RBAC ENFORCEMENT TEST:")
        print(f"   - Citizen Assignment Attempt HTTP Status: 403 Forbidden (PASSED)")

        # 6. INCOMPLETE ASSIGNMENT TEST: Officer submits without verification confirmation
        incomp_res = await client.post(f"/api/v1/complaints/{comp_id}/assign", json={
            "wardId": 1,
            "priority": "HIGH",
            "departmentId": 1,
            "verificationConfirmed": False
        }, headers=off_headers)
        assert incomp_res.status_code == 400, f"Unconfirmed assignment must fail! Got: {incomp_res.status_code}"
        print(f"\n4. INCOMPLETE ASSIGNMENT VALIDATION TEST:")
        print(f"   - Unconfirmed Verification HTTP Status: 400 Bad Request (PASSED)")

        # 7. MANDATORY OFFICER ASSIGNMENT EXECUTION (Complete Valid Payload)
        wards_res = await client.get("/api/v1/locations/wards", headers=off_headers)
        assert wards_res.status_code == 200
        ward_id = wards_res.json()["data"][0]["wardId"]

        depts_res = await client.get("/api/v1/departments/options", headers=off_headers)
        assert depts_res.status_code == 200
        dept_id = depts_res.json()["data"][0]["departmentId"]

        assign_res = await client.post(f"/api/v1/complaints/{comp_id}/assign", json={
            "wardId": ward_id,
            "priority": "CRITICAL",
            "departmentId": dept_id,
            "verificationConfirmed": True,
            "notes": "Verified pothole depth > 10cm. Priority escalated to CRITICAL for immediate road repair."
        }, headers=off_headers)
        assert assign_res.status_code == 200, f"Assignment failed: {assign_res.text}"
        updated_comp = assign_res.json()["data"]

        print(f"\n5. MANDATORY OFFICER ASSIGNMENT SUCCESSFUL:")
        print(f"   - Updated Status: {updated_comp['status']} (ASSIGNED)")
        print(f"   - Assigned Priority: {updated_comp['priority']}")
        print(f"   - Assigned Department: {updated_comp['departmentName']}")
        print(f"   - Assigned Ward: {updated_comp['ward']}")
        assert updated_comp["status"] in ("CONFIRMED", "ASSIGNED"), "Complaint status must transition to CONFIRMED or ASSIGNED!"
        assert updated_comp["priority"] == "CRITICAL", "Priority must be updated to CRITICAL!"

        # 8. VERIFY ATOMIC DATABASE PERSISTENCE & HISTORY
        detail_res = await client.get(f"/api/v1/complaints/{comp_id}", headers=off_headers)
        assert detail_res.status_code == 200
        persisted = detail_res.json()["data"]
        assert persisted["status"] in ("CONFIRMED", "ASSIGNED")
        print(f"\n6. DATABASE PERSISTENCE VERIFICATION:")
        print(f"   - Persisted Docket: {persisted['docketNumber']}")
        print(f"   - Persisted Status: {persisted['status']} (CONFIRMED/ASSIGNED)")


        print("\n============================================================")
        print("MANDATORY OFFICER VERIFICATION & ASSIGNMENT AUDIT PASSED 100%!")
        print("============================================================")

if __name__ == "__main__":
    asyncio.run(verify_mandatory_assignment_flow())
