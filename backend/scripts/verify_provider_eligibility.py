import asyncio
import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

import httpx
from app.main import app
from app.core.config import settings

async def verify_provider_eligibility_and_workload():
    print("============================================================")
    print("CIVICSAATHI DYNAMIC EXECUTION PROVIDER ELIGIBILITY & WORKLOAD AUDIT")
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

        # 2. Fetch Departments list to get actual IDs
        depts_res = await client.get("/api/v1/departments/options", headers=headers)
        depts = depts_res.json()["data"]
        print("\nALL DEPARTMENTS IN DB:")
        for d in depts:
            print(f"  - ID #{d['departmentId']}: {d['departmentName']}")

        all_provs_res = await client.get("/api/v1/users/execution-providers", headers=headers)
        all_provs = all_provs_res.json()["data"]
        print("\nALL EXECUTION PROVIDERS IN DB:")
        for p in all_provs:
            print(f"  - EP #{p['userId']} '{p['organizationName']}' | Dept ID #{p['departmentId']} ({p['departmentName']}) | Spec: {p['specialization']}")

        roads_dept = next((d for d in depts if "Roads" in d["departmentName"]), depts[0])
        water_dept = next((d for d in depts if "Water" in d["departmentName"]), depts[1] if len(depts) > 1 else depts[0])


        roads_dept_id = roads_dept["departmentId"]
        water_dept_id = water_dept["departmentId"]

        # 3. Fetch Roads & Transport Department Execution Providers
        roads_res = await client.get(f"/api/v1/users/execution-providers?departmentId={roads_dept_id}", headers=headers)
        assert roads_res.status_code == 200, f"Roads providers failed: {roads_res.text}"
        roads_providers = roads_res.json()["data"]

        print(f"\n1. ROADS & TRANSPORT DEPARTMENT (Dept '{roads_dept['departmentName']}' #{roads_dept_id}) ELIGIBLE PROVIDERS ({len(roads_providers)} returned):")
        for p in roads_providers:
            print(f"   - {p['organizationName']} | Dept: {p['departmentName']} (ID #{p['departmentId']}) | Spec: {p['specialization']} | Workload: {p['currentWorkload']} orders | Lowest: {p.get('isLowestWorkload')}")
            assert p["departmentId"] == roads_dept_id, f"Provider {p['organizationName']} does not belong to Department #{roads_dept_id}!"
            assert any(k in p["specialization"].lower() for k in ["road", "pothole", "asphalt", "infrastructure"]), f"Provider {p['organizationName']} specialization is invalid for Roads!"

        print("\n   [PASS] All returned Roads providers match Department & Road Capabilities strictly!")

        # 4. Fetch Water Supply & Sewerage Board Providers
        water_res = await client.get(f"/api/v1/users/execution-providers?departmentId={water_dept_id}", headers=headers)
        assert water_res.status_code == 200
        water_providers = water_res.json()["data"]

        print(f"\n2. WATER SUPPLY & SEWERAGE BOARD (Dept '{water_dept['departmentName']}' #{water_dept_id}) ELIGIBLE PROVIDERS ({len(water_providers)} returned):")
        for p in water_providers:
            print(f"   - {p['organizationName']} | Dept: {p['departmentName']} (ID #{p['departmentId']}) | Spec: {p['specialization']}")
            assert p["departmentId"] == water_dept_id, f"Provider {p['organizationName']} does not belong to Department #{water_dept_id}!"
            assert "water" in p["specialization"].lower() or "pipeline" in p["specialization"].lower() or "sewerage" in p["specialization"].lower()

        print("   [PASS] All returned Water providers match Department & Water Capabilities strictly!")


        # 4. Verify Lowest Workload Determination
        print("\n3. VERIFYING DYNAMIC WORKLOAD & LOWEST WORKLOAD BADGE CALCULATION:")
        min_wl = min(p["currentWorkload"] for p in roads_providers) if roads_providers else 0
        for p in roads_providers:
            expected_lowest = (p["currentWorkload"] == min_wl)
            assert p.get("isLowestWorkload") == expected_lowest, f"Provider {p['organizationName']} lowest workload flag mismatch!"

        print("   [PASS] LOWEST WORKLOAD flag is calculated dynamically from DB work orders!")

    print("\n============================================================")
    print("EXECUTION PROVIDER ELIGIBILITY & WORKLOAD AUDIT PASSED 100%!")
    print("============================================================")

if __name__ == "__main__":
    asyncio.run(verify_provider_eligibility_and_workload())
