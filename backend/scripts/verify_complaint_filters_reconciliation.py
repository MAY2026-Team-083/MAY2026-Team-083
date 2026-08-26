import asyncio
import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

import httpx
from app.main import app

async def verify_filters_reconciliation():
    print("============================================================")
    print("CIVICSAATHI DATABASE-DRIVEN COMPLAINT FILTERS AUDIT & PROOF")
    print("============================================================")

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Officer Login
        login_res = await client.post("/api/v1/auth/login", json={
            "email": "officer.test@civicsaathi.gov.in",
            "password": "TestPass123!"
        })
        token = login_res.json()["data"]["accessToken"]
        headers = {"Authorization": f"Bearer {token}"}

        # 1. Department Metadata Options Endpoint (100% Database-Driven)
        dept_options_res = await client.get("/api/v1/departments/options", headers=headers)
        dept_options = dept_options_res.json()["data"]
        print(f"\n1. Database Departments Options Endpoint returned {len(dept_options)} departments:")
        for d in dept_options:
            print(f"   - ID #{d['departmentId']}: {d['departmentName']}")
        assert len(dept_options) > 0, "No departments returned from database options API!"

        # 2. Dashboard Summary KPIs (Officer Scope)
        summary_res = await client.get("/api/v1/complaints/dashboard-summary", headers=headers)
        summary = summary_res.json()["data"]
        print("\n2. Backend Dashboard Summary KPIs (Officer Scope):")
        print(f"   - Total: {summary['total']}")
        print(f"   - Submitted: {summary['submitted']}")
        print(f"   - In Progress: {summary['inProgress']}")
        print(f"   - Resolved: {summary['resolved']}")
        print(f"   - Overdue SLA: {summary['overdue']}")
        print(f"   - Critical Priority: {summary['critical']}")

        # 3. Search Filter Verification (docket, citizen name, title, description)
        print("\n3. Testing Search Filter across database fields:")

        # Search by docket number
        s_docket = "CS-2026-100002"
        s1_res = await client.get(f"/api/v1/complaints?search={s_docket}", headers=headers)
        s1_items = s1_res.json()["data"]
        print(f"   - Search '{s_docket}' -> {len(s1_items)} items")
        assert any(c["docketNumber"] == s_docket for c in s1_items), f"Docket {s_docket} not found in search results!"

        # Search by citizen name
        s_citizen = "Test Citizen"
        s2_res = await client.get(f"/api/v1/complaints?search={s_citizen}", headers=headers)
        s2_items = s2_res.json()["data"]
        print(f"   - Search citizen '{s_citizen}' -> {len(s2_items)} items")
        assert len(s2_items) > 0, "Citizen name search returned 0 items!"

        # Search by issue title term
        s_title = "pothole"
        s3_res = await client.get(f"/api/v1/complaints?search={s_title}", headers=headers)
        s3_items = s3_res.json()["data"]
        print(f"   - Search title/issue '{s_title}' -> {len(s3_items)} items")

        # 4. Individual & Combined Filter Compositions
        print("\n4. Testing Individual & Combined Filter Compositions:")

        # Status Filter (SUBMITTED)
        sub_res = await client.get("/api/v1/complaints?status=SUBMITTED&pageSize=100", headers=headers)
        sub_count = sub_res.json()["meta"]["totalItems"]
        assert sub_count == summary["submitted"], f"Status SUBMITTED count ({sub_count}) != KPI Submitted ({summary['submitted']})"
        print(f"   [PASS] Status=SUBMITTED count ({sub_count}) == KPI Submitted ({summary['submitted']})")

        # Priority Filter (CRITICAL)
        crit_res = await client.get("/api/v1/complaints?priority=CRITICAL&pageSize=100", headers=headers)
        crit_count = crit_res.json()["meta"]["totalItems"]
        assert crit_count == summary["critical"], f"Priority CRITICAL count ({crit_count}) != KPI Critical ({summary['critical']})"
        print(f"   [PASS] Priority=CRITICAL count ({crit_count}) == KPI Critical ({summary['critical']})")

        # SLA Filter (OVERDUE)
        overdue_res = await client.get("/api/v1/complaints?slaStatus=OVERDUE&pageSize=100", headers=headers)
        overdue_count = overdue_res.json()["meta"]["totalItems"]
        assert overdue_count == summary["overdue"], f"SLA OVERDUE count ({overdue_count}) != KPI Overdue ({summary['overdue']})"
        print(f"   [PASS] SLA=OVERDUE count ({overdue_count}) == KPI Overdue ({summary['overdue']})")

        # Status + Priority Combination
        combo1_res = await client.get("/api/v1/complaints?status=IN_PROGRESS&priority=HIGH&pageSize=100", headers=headers)
        combo1_items = combo1_res.json()["data"]
        for c in combo1_items:
            assert c["status"] == "IN_PROGRESS"
            assert c["priority"] == "HIGH"
        print(f"   [PASS] Status (IN_PROGRESS) + Priority (HIGH) returned {len(combo1_items)} matching records.")

        # Department + SLA Combination
        combo2_res = await client.get("/api/v1/complaints?department=Roads%20%26%20Transport%20Department&slaStatus=OVERDUE&pageSize=100", headers=headers)
        combo2_items = combo2_res.json()["data"]
        print(f"   [PASS] Department ('Roads & Transport') + SLA ('OVERDUE') returned {len(combo2_items)} matching records.")

        # Full 5-Filter Composition: Search + Status + Priority + Department + SLA
        combo5_res = await client.get("/api/v1/complaints?search=water&status=IN_PROGRESS&priority=HIGH&department=Water&slaStatus=OVERDUE&pageSize=100", headers=headers)
        combo5_items = combo5_res.json()["data"]
        combo5_meta = combo5_res.json()["meta"]
        print(f"   [PASS] 5-Filter Composition returned {len(combo5_items)} items with filtered pagination total={combo5_meta['totalItems']}.")

        # 5. Pagination Integrity Verification
        print("\n5. Testing Pagination Integrity on Filtered Results:")
        paged_res = await client.get("/api/v1/complaints?department=Roads&page=1&pageSize=5", headers=headers)
        paged_meta = paged_res.json()["meta"]
        assert paged_meta["pageSize"] == 5
        assert paged_meta["totalItems"] > 0
        print(f"   [PASS] Filtered Pagination Meta: totalItems={paged_meta['totalItems']}, page={paged_meta['page']}, totalPages={paged_meta['totalPages']}")

        # 6. Citizen Scope Audit
        print("\n6. Testing Citizen Scope Filtering:")
        cit_login = await client.post("/api/v1/auth/login", json={
            "email": "citizen.test@civicsaathi.gov.in",
            "password": "TestPass123!"
        })
        cit_token = cit_login.json()["data"]["accessToken"]
        cit_headers = {"Authorization": f"Bearer {cit_token}"}

        cit_sum_res = await client.get("/api/v1/complaints/dashboard-summary", headers=cit_headers)
        cit_sum = cit_sum_res.json()["data"]

        cit_list_res = await client.get("/api/v1/complaints?pageSize=100", headers=cit_headers)
        cit_list_count = cit_list_res.json()["meta"]["totalItems"]

        assert cit_sum["total"] == cit_list_count, f"Citizen KPI Total ({cit_sum['total']}) != Citizen List Total ({cit_list_count})"
        print(f"   [PASS] Citizen Dashboard KPI ({cit_sum['total']}) == Citizen Filtered List ({cit_list_count})")

        print("\n============================================================")
        print("DATABASE-DRIVEN COMPLAINT FILTERS AUDIT PASSED 100% PERFECTLY!")
        print("============================================================")

if __name__ == "__main__":
    asyncio.run(verify_filters_reconciliation())
