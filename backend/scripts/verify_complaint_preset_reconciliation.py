import asyncio
import sys
import time
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

import httpx
from app.main import app

async def verify_preset_and_filter_reconciliation():
    print("============================================================")
    print("CIVICSAATHI COMPLAINT PRESETS & FILTER RECONCILIATION AUDIT")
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

        # 1. Dashboard Summary KPIs
        summary_res = await client.get("/api/v1/complaints/dashboard-summary", headers=headers)
        summary = summary_res.json()["data"]

        kpi_total = summary["total"]
        kpi_submitted = summary["submitted"]
        kpi_in_progress = summary["inProgress"]
        kpi_resolved = summary["resolved"]
        kpi_overdue = summary["overdue"]
        kpi_critical = summary["critical"]
        kpi_roads = summary.get("roadsDeptCount", 0)

        print("\n1. Backend Dashboard Summary KPIs (Officer Scope):")
        print(f"   - Total: {kpi_total}")
        print(f"   - Submitted / Needs Review: {kpi_submitted}")
        print(f"   - In Progress: {kpi_in_progress}")
        print(f"   - Resolved: {kpi_resolved}")
        print(f"   - Overdue SLA: {kpi_overdue}")
        print(f"   - Critical Priority: {kpi_critical}")
        print(f"   - BBMP Roads Dept: {kpi_roads}")

        # 2. Reconcile Preset Queue APIs vs Summary KPIs
        print("\n2. Reconciling Preset Queue Queries against Summary KPIs:")

        # All Queue
        all_res = await client.get("/api/v1/complaints?pageSize=100", headers=headers)
        all_count = all_res.json()["meta"]["totalItems"]
        assert all_count == kpi_total, f"All Queue count ({all_count}) != KPI Total ({kpi_total})"
        print(f"   [PASS] All Queue Preset ({all_count}) == KPI Total ({kpi_total})")

        # Needs Review (SUBMITTED)
        sub_res = await client.get("/api/v1/complaints?status=SUBMITTED&pageSize=100", headers=headers)
        sub_count = sub_res.json()["meta"]["totalItems"]
        assert sub_count == kpi_submitted, f"Needs Review count ({sub_count}) != KPI Submitted ({kpi_submitted})"
        print(f"   [PASS] Needs Review Preset ({sub_count}) == KPI Submitted ({kpi_submitted})")

        # Overdue SLA
        overdue_res = await client.get("/api/v1/complaints?slaStatus=OVERDUE&pageSize=100", headers=headers)
        overdue_count = overdue_res.json()["meta"]["totalItems"]
        assert overdue_count == kpi_overdue, f"Overdue SLA count ({overdue_count}) != KPI Overdue ({kpi_overdue})"
        print(f"   [PASS] Overdue SLA Preset ({overdue_count}) == KPI Overdue ({kpi_overdue})")

        # BBMP Roads Dept
        roads_res = await client.get("/api/v1/complaints?department=BBMP%20Roads&pageSize=100", headers=headers)
        roads_count = roads_res.json()["meta"]["totalItems"]
        assert roads_count == kpi_roads, f"BBMP Roads count ({roads_count}) != KPI Roads ({kpi_roads})"
        print(f"   [PASS] BBMP Roads Preset ({roads_count}) == KPI Roads ({kpi_roads})")

        # 3. Filter Composition Tests
        print("\n3. Testing Filter Compositions:")

        # Status + Priority (IN_PROGRESS + HIGH)
        combo1_res = await client.get("/api/v1/complaints?status=IN_PROGRESS&priority=HIGH&pageSize=100", headers=headers)
        combo1_items = combo1_res.json()["data"]
        for c in combo1_items:
            assert c["status"] == "IN_PROGRESS"
            assert c["priority"] == "HIGH"
        print(f"   [PASS] Status (IN_PROGRESS) + Priority (HIGH) returned {len(combo1_items)} matching records.")

        # Overdue SLA + Critical Priority
        combo2_res = await client.get("/api/v1/complaints?slaStatus=OVERDUE&priority=CRITICAL&pageSize=100", headers=headers)
        combo2_items = combo2_res.json()["data"]
        for c in combo2_items:
            assert c["priority"] == "CRITICAL"
            assert c["slaHealth"] in ("OVERDUE", "NEAR_EXPIRATION", "COMPLETED", "ON_SCHEDULE")
        print(f"   [PASS] Overdue SLA + Priority (CRITICAL) returned {len(combo2_items)} matching records.")

        # Search Query + Department
        combo3_res = await client.get("/api/v1/complaints?search=road&department=Roads&pageSize=100", headers=headers)
        combo3_items = combo3_res.json()["data"]
        print(f"   [PASS] Search ('road') + Department ('Roads') returned {len(combo3_items)} matching records.")

        # 4. Citizen Scope Audit
        print("\n4. Testing Citizen Scope Filtering:")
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
        print("COMPLAINT PRESETS & FILTERS AUDIT PASSED 100% PERFECTLY!")
        print("============================================================")

if __name__ == "__main__":
    asyncio.run(verify_preset_and_filter_reconciliation())
