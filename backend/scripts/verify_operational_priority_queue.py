import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select
from app.db.session import AsyncSessionLocal
from app.services.seed_service import SeedService
from app.services.complaint_service import ComplaintService
from app.api.deps import CurrentUser
from app.db.enums import UserRole, ComplaintStatus, PriorityLevel, WorkStatus
from app.db.models.complaint import Complaint
from app.db.models.assignment import Assignment
from app.db.models.work_order import WorkOrder


async def verify_priority_queue():
    print("=" * 90)
    print("MUNICIPAL OPERATIONS PRIORITY QUEUE & DETERMINISTIC SORTING AUDIT")
    print("=" * 90)

    # 1. Initialize seed data state
    async with AsyncSessionLocal() as seed_db:
        seeder = SeedService(seed_db)
        await seeder.ensure_demo_dataset(version=4, verbose=False)

    # 2. Query complaints as Officer
    async with AsyncSessionLocal() as db:
        svc = ComplaintService(db)
        from app.db.enums import AccountStatus
        officer = CurrentUser(
            user_id=1,
            role=UserRole.DEPARTMENT_OFFICER,
            status=AccountStatus.ACTIVE,
            session_id="test-session",
        )


        from app.api.deps import PageParams
        params = PageParams(page=1, page_size=50)


        # A. Query default list (full operational queue)
        items, total = await svc.list_complaints(
            requester=officer,
            params=params,
            status=None,
            category_id=None,
            ward=None,
            citizen_id=None,
            department_id=None,
            date_from=None,
            date_to=None,
        )

        print(f"\n1. DEFAULT OPERATIONAL QUEUE (Total items: {total}):\n")
        header = f"{'DOCKET ID':<25} | {'PRIORITY':<10} | {'STATUS':<20} | {'PROVIDER':<30} | {'WORK ORDER':<12} | {'SLA HEALTH':<10}"
        print(header)
        print("-" * len(header))

        for idx, item in enumerate(items[:15]):
            prio = item.priority or "MEDIUM"
            ep_name = item.contractor_name or "NOT ASSIGNED"
            wo_num = item.work_order_number or "NOT CREATED"
            req_asgn = "ASSIGNMENT REQUIRED" if item.requires_assignment else item.status
            sla_h = item.sla_health or "ON_TRACK"
            print(f"#{item.docket_number:<24} | {prio:<10} | {req_asgn:<20} | {ep_name[:30]:<30} | {wo_num:<12} | {sla_h:<10}")

        # B. Verify Case 1-3: Critical, High, Medium ordering in Action Queue
        actionable_items = [c for c in items if c.requires_assignment]
        print(f"\n2. ACTIONABLE UNASSIGNED QUEUE (Items requiring assignment: {len(actionable_items)}):")
        
        for idx, c in enumerate(actionable_items[:5]):
            print(f"   [{idx + 1}] #{c.docket_number} | Priority: {c.priority} | Requires Assignment: {c.requires_assignment}")

        if actionable_items:
            # Assert CRITICAL comes before HIGH, HIGH before MEDIUM
            prios = [c.priority for c in actionable_items]
            crit_indices = [i for i, p in enumerate(prios) if p == "CRITICAL"]
            high_indices = [i for i, p in enumerate(prios) if p == "HIGH"]
            med_indices = [i for i, p in enumerate(prios) if p == "MEDIUM"]

            if crit_indices and high_indices:
                assert min(crit_indices) < min(high_indices), "CRITICAL priority must appear before HIGH priority!"
                print("   [PASS] Case 1 & 2 Verified: CRITICAL appears before HIGH priority!")

            if high_indices and med_indices:
                assert min(high_indices) < min(med_indices), "HIGH priority must appear before MEDIUM priority!"
                print("   [PASS] Case 2 & 3 Verified: HIGH appears before MEDIUM priority!")

        # C. Query Needs Assignment Filter Specifically
        needs_items, needs_total = await svc.list_complaints(
            requester=officer,
            params=params,
            status=None,
            category_id=None,
            ward=None,
            citizen_id=None,
            department_id=None,
            date_from=None,
            date_to=None,
            needs_assignment=True,
        )

        print(f"\n3. 'NEEDS ASSIGNMENT' FILTERED QUEUE ({needs_total} items):")
        for item in needs_items[:5]:
            assert item.contractor_name is None, f"Dispatched complaint {item.docket_number} appeared in Needs Assignment filter!"
            assert item.work_order_number is None, f"Complaint with Work Order {item.work_order_number} appeared in Needs Assignment filter!"
            print(f"   [PASS] #{item.docket_number} | Priority: {item.priority} | Provider: NOT ASSIGNED | Work Order: NOT CREATED")

        print("\n============================================================")
        print("ALL OPERATIONAL PRIORITY QUEUE AUDITS PASSED 100% PERFECTLY!")
        print("============================================================")


if __name__ == "__main__":
    asyncio.run(verify_priority_queue())
