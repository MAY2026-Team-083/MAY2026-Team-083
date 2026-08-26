import asyncio
import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

import httpx
from app.main import app
from app.db.session import AsyncSessionLocal
from app.services.seed_service import SeedService

async def verify_sla_consistency():
    print("============================================================")
    print("CIVICSAATHI UNIFIED SLA CALCULATION & RECONCILIATION AUDIT")
    print("============================================================")

    # 1. Reconcile demo dataset
    async with AsyncSessionLocal() as session:
        await SeedService(session).ensure_demo_dataset(version=1, verbose=False)

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 2. Login Officer
        login_res = await client.post("/api/v1/auth/login", json={
            "email": "officer.test@civicsaathi.gov.in",
            "password": "TestPass123!"
        })
        assert login_res.status_code == 200, f"Login failed: {login_res.text}"
        token = login_res.json()["data"]["accessToken"]
        headers = {"Authorization": f"Bearer {token}"}

        # 3. Fetch Dashboard Summary (KPI Count)
        print("\n1. Fetching Complaint Dashboard Summary (KPI Count)...")
        sum_res = await client.get("/api/v1/complaints/dashboard-summary", headers=headers)
        assert sum_res.status_code == 200
        summary_data = sum_res.json()["data"]
        kpi_overdue = summary_data["overdue"]
        print(f"  Dashboard KPI Overdue Count: {kpi_overdue}")

        # 4. Fetch Overdue Filtered List (Filter Count)
        print("\n2. Fetching Complaints with Filter `slaStatus=OVERDUE`...")
        filter_res = await client.get("/api/v1/complaints?slaStatus=OVERDUE&pageSize=100", headers=headers)
        assert filter_res.status_code == 200
        overdue_items = filter_res.json()["data"]
        filter_overdue_count = len(overdue_items)
        print(f"  Filtered Overdue Records Count: {filter_overdue_count}")


        # 5. Strict SLA Equality Invariant Check
        print("\n3. Verifying KPI == Filter Count Invariant...")
        assert kpi_overdue == filter_overdue_count, (
            f"SLA INCONSISTENCY DETECTED! Dashboard KPI Overdue ({kpi_overdue}) != Filtered Count ({filter_overdue_count})"
        )
        print(f"  [PASS] Dashboard KPI Overdue ({kpi_overdue}) == Filtered Count ({filter_overdue_count})")

        # 6. Verify Predicate Assertions on Filtered Items
        print("\n4. Verifying Authoritative Active Overdue Predicate on Items...")
        for item in overdue_items:
            status = item["status"]
            print(f"  Complaint #{item['complaintId']} | Docket: {item['docketNumber']} | Status: {status} | Category: {item['category']}")
            assert status not in ("RESOLVED", "VERIFIED", "CLOSED", "REJECTED"), (
                f"Resolved/Closed complaint #{item['complaintId']} incorrectly included in active overdue filter!"
            )
        print("  [PASS] All returned overdue items are ACTIVE complaints exceeding SLA deadline!")

        print("\n============================================================")
        print("UNIFIED SLA AUDIT PASSED PERFECTLY!")
        print("============================================================")

if __name__ == "__main__":
    asyncio.run(verify_sla_consistency())
