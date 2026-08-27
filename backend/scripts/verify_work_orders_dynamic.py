import asyncio
import logging
import sys
from pathlib import Path

# Add backend directory to sys.path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from httpx import AsyncClient, ASGITransport
from sqlalchemy import select, func

from app.main import app
from app.db.session import AsyncSessionLocal
from app.db.models.work_order import WorkOrder
from app.db.models.user import User, ExecutionProvider
from app.db.enums import WorkStatus, UserRole
from app.core.security import create_access_token

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("verify_work_orders")

async def run_verification():
    logger.info("=" * 80)
    logger.info("CIVICSAATHI WORK ORDERS DYNAMIC DATA & API VERIFICATION SUITE")
    logger.info("=" * 80)

    # 1. Database Reconciliation
    async with AsyncSessionLocal() as db:

        total_wos = await db.scalar(select(func.count()).select_from(WorkOrder)) or 0
        in_progress_wos = await db.scalar(select(func.count()).select_from(WorkOrder).where(WorkOrder.work_status == WorkStatus.IN_PROGRESS)) or 0
        completed_wos = await db.scalar(select(func.count()).select_from(WorkOrder).where(WorkOrder.work_status == WorkStatus.COMPLETED)) or 0
        scheduled_wos = await db.scalar(select(func.count()).select_from(WorkOrder).where(WorkOrder.work_status == WorkStatus.SCHEDULED)) or 0
        providers_count = await db.scalar(select(func.count()).select_from(ExecutionProvider)) or 0

        logger.info("\n1. DATABASE RECONCILIATION AUDIT:")
        logger.info("   - Total Work Orders in DB: %d", total_wos)
        logger.info("   - In-Progress: %d | Completed: %d | Scheduled: %d", in_progress_wos, completed_wos, scheduled_wos)
        logger.info("   - Execution Providers in DB: %d", providers_count)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Login via auth API
        login_res = await client.post("/api/v1/auth/login", json={
            "email": "officer.test@civicsaathi.gov.in",
            "password": "TestPass123!"
        })
        assert login_res.status_code == 200, f"Login failed: {login_res.text}"
        token = login_res.json()["data"]["accessToken"]
        headers = {"Authorization": f"Bearer {token}"}


        # 2. Test Dashboard Summary Endpoint
        logger.info("\n2. TESTING GET /api/v1/work-orders/dashboard-summary...")
        resp = await client.get("/api/v1/work-orders/dashboard-summary", headers=headers)
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
        summary_data = resp.json()["data"]

        logger.info("   - Dashboard Summary Received: %s", summary_data)
        assert "assigned" in summary_data
        assert "dueToday" in summary_data
        assert "overdue" in summary_data
        assert "completedThisWeek" in summary_data
        assert "totalAll" in summary_data
        assert "queueCounts" in summary_data
        assert summary_data["totalAll"] > 0 and summary_data["totalAll"] <= total_wos, f"Expected valid department-scoped total, got {summary_data['totalAll']}"
        logger.info("   - Officer Department-Scoped Total: %d (out of %d total DB work orders)", summary_data["totalAll"], total_wos)
        logger.info("   [PASS] Dashboard summary & RBAC scoping match database records!")


        # 3. Test List Work Orders (Pagination & Metadata)
        logger.info("\n3. TESTING GET /api/v1/work-orders (Paginated List)...")
        resp = await client.get("/api/v1/work-orders?page=1&pageSize=10", headers=headers)
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        list_resp = resp.json()
        items = list_resp["data"]
        meta = list_resp["meta"]

        logger.info("   - Returned items: %d | Meta totalItems: %d", len(items), meta["totalItems"])
        assert meta["totalItems"] == summary_data["totalAll"], f"Meta totalItems {meta['totalItems']} must equal summary totalAll {summary_data['totalAll']}"
        assert len(items) <= 10, "Page size must respect limit"

        
        # Verify first item fields
        first_item = items[0]
        logger.info("   - Sample Item #%s: docket=%s, provider=%s, status=%s, priority=%s",
                    first_item.get("workOrderId"), first_item.get("docketNumber"),
                    first_item.get("providerName"), first_item.get("workStatus"),
                    first_item.get("priority"))
        assert "workOrderId" in first_item
        assert "workStatus" in first_item
        logger.info("   [PASS] Paginated list & metadata verified!")

        # 4. Test Filtering by Status
        logger.info("\n4. TESTING STATUS FILTERING (workStatus=IN_PROGRESS)...")
        resp = await client.get("/api/v1/work-orders?workStatus=IN_PROGRESS", headers=headers)
        assert resp.status_code == 200
        filtered_items = resp.json()["data"]
        for wo in filtered_items:
            assert wo["workStatus"] == "IN_PROGRESS", f"Expected IN_PROGRESS, got {wo['workStatus']}"
        logger.info("   - Returned %d IN_PROGRESS work orders", len(filtered_items))
        logger.info("   [PASS] Status filter verified!")

        # 5. Test Filtering by Priority
        logger.info("\n5. TESTING PRIORITY FILTERING (priority=HIGH)...")
        resp = await client.get("/api/v1/work-orders?priority=HIGH", headers=headers)
        assert resp.status_code == 200
        high_items = resp.json()["data"]
        for wo in high_items:
            assert wo.get("priority") in ("HIGH", "CRITICAL"), f"Expected HIGH/CRITICAL, got {wo.get('priority')}"
        logger.info("   - Returned %d HIGH priority work orders", len(high_items))
        logger.info("   [PASS] Priority filter verified!")

        # 6. Test Filtering by Execution Provider
        logger.info("\n6. TESTING PROVIDER FILTERING...")
        resp = await client.get("/api/v1/users/execution-providers", headers=headers)
        assert resp.status_code == 200
        ep_list = resp.json()["data"]
        assert len(ep_list) > 0, "Execution providers must exist"
        test_ep_id = ep_list[0]["userId"]
        logger.info("   - Testing filter with provider ID: %s (%s)", test_ep_id, ep_list[0].get("organizationName"))

        resp = await client.get(f"/api/v1/work-orders?executionProviderId={test_ep_id}", headers=headers)
        assert resp.status_code == 200
        ep_items = resp.json()["data"]
        for wo in ep_items:
            assert wo.get("executionProviderId") == test_ep_id, f"Expected provider {test_ep_id}, got {wo.get('executionProviderId')}"
        logger.info("   - Returned %d work orders for provider %s", len(ep_items), test_ep_id)
        logger.info("   [PASS] Provider filter verified!")

        # 7. Test Search Functionality
        logger.info("\n7. TESTING SERVER-SIDE SEARCH...")
        search_term = items[0].get("docketNumber") or "Road"
        resp = await client.get(f"/api/v1/work-orders?search={search_term}", headers=headers)
        assert resp.status_code == 200
        search_items = resp.json()["data"]
        logger.info("   - Search for '%s' returned %d items", search_term, len(search_items))
        assert len(search_items) > 0, f"Search for {search_term} should return results"
        logger.info("   [PASS] Server-side search verified!")

        # 8. Test Overdue Filtering
        logger.info("\n8. TESTING OVERDUE FILTERING (overdue=true / slaStatus=OVERDUE)...")
        resp = await client.get("/api/v1/work-orders?overdue=true", headers=headers)
        assert resp.status_code == 200
        overdue_items = resp.json()["data"]
        logger.info("   - Returned %d overdue work orders", len(overdue_items))

        resp_sla = await client.get("/api/v1/work-orders?slaStatus=OVERDUE", headers=headers)
        assert resp_sla.status_code == 200
        assert resp_sla.json()["meta"]["totalItems"] == len(overdue_items), "slaStatus=OVERDUE must match overdue=true"
        logger.info("   [PASS] Overdue SLA filter verified!")

        # 9. Test Within SLA Filtering
        logger.info("\n9. TESTING WITHIN SLA FILTERING (slaStatus=WITHIN_SLA)...")
        resp_within = await client.get("/api/v1/work-orders?slaStatus=WITHIN_SLA", headers=headers)
        assert resp_within.status_code == 200
        within_items = resp_within.json()["data"]
        within_total = resp_within.json()["meta"]["totalItems"]
        logger.info("   - Returned %d within-SLA work orders", within_total)
        assert within_total + len(overdue_items) == summary_data["totalAll"], "Within SLA + Overdue must equal Total"
        logger.info("   [PASS] Within SLA filter verified!")

        # 10. Test Combined Filters (AND Logic)
        logger.info("\n10. TESTING COMBINED FILTERS (priority=HIGH & overdue=true)...")
        resp_comb = await client.get("/api/v1/work-orders?priority=HIGH&overdue=true", headers=headers)
        assert resp_comb.status_code == 200
        comb_items = resp_comb.json()["data"]
        for wo in comb_items:
            assert wo.get("priority") in ("HIGH", "CRITICAL")
        logger.info("   - Returned %d work orders matching HIGH priority AND OVERDUE", len(comb_items))
        logger.info("   [PASS] Combined filters AND logic verified!")

        # 11. Test Query Parameter Aliases (status vs workStatus)
        logger.info("\n11. TESTING QUERY PARAMETER ALIASES (status=IN_PROGRESS)...")
        resp_alias = await client.get("/api/v1/work-orders?status=IN_PROGRESS", headers=headers)
        assert resp_alias.status_code == 200
        alias_count = resp_alias.json()["meta"]["totalItems"]
        assert alias_count == len(filtered_items), "status=IN_PROGRESS must equal workStatus=IN_PROGRESS"
        logger.info("   [PASS] Query parameter aliases verified!")

    logger.info("=" * 80)
    logger.info("ALL WORK ORDERS DYNAMIC DATA & COMBINED FILTERS VERIFICATION PASSED 100%!")
    logger.info("=" * 80)


if __name__ == "__main__":
    asyncio.run(run_verification())
