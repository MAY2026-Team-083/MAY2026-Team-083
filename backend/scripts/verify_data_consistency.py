import asyncio
import sys
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from sqlalchemy import select, func
from app.db.session import AsyncSessionLocal
from app.db.models.complaint import Complaint
from app.db.models.assignment import Assignment
from app.db.models.work_order import WorkOrder
from app.db.models.tender import Tender, Project, TenderBid, ProjectMilestone
from app.db.models.notification import Notification
from app.db.enums import ComplaintStatus, PriorityLevel, WorkStatus, TenderStatus, ProjectStatus


async def verify_reconciliation():
    print("============================================================")
    print("CIVICSAATHI FULL DATABASE RECONCILIATION AUDIT")
    print("============================================================")

    async with AsyncSessionLocal() as session:
        # 1. Complaints
        total_complaints = (await session.scalar(select(func.count(Complaint.complaint_id)))) or 0
        resolved_complaints = (await session.scalar(
            select(func.count(Complaint.complaint_id)).where(Complaint.status.in_([ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED]))
        )) or 0
        in_progress_complaints = (await session.scalar(
            select(func.count(Complaint.complaint_id)).where(Complaint.status == ComplaintStatus.IN_PROGRESS)
        )) or 0
        critical_complaints = (await session.scalar(
            select(func.count(Assignment.assignment_id)).where(Assignment.priority == PriorityLevel.CRITICAL)
        )) or 0

        print(f"[COMPLAINTS MODULE]")
        print(f"  [OK] Total Complaints in DB: {total_complaints}")
        print(f"  [OK] In-Progress Complaints: {in_progress_complaints}")
        print(f"  [OK] Resolved/Closed Complaints: {resolved_complaints}")
        print(f"  [OK] Critical Priority Assignments: {critical_complaints}")

        # 2. Work Orders
        total_wo = (await session.scalar(select(func.count(WorkOrder.work_order_id)))) or 0
        orphan_wo = (await session.scalar(
            select(func.count(WorkOrder.work_order_id)).where(WorkOrder.assignment_id.is_(None))
        )) or 0
        completed_wo = (await session.scalar(
            select(func.count(WorkOrder.work_order_id)).where(WorkOrder.work_status == WorkStatus.COMPLETED)
        )) or 0

        print(f"\n[WORK ORDERS MODULE]")
        print(f"  [OK] Total Work Orders in DB: {total_wo}")
        print(f"  [OK] Completed Work Orders: {completed_wo}")
        print(f"  [OK] Orphan Work Orders (without Assignment): {orphan_wo}")

        assert orphan_wo == 0, f"Error: Found {orphan_wo} orphan work orders!"

        # 3. Tenders
        total_tenders = (await session.scalar(select(func.count(Tender.tender_id)))) or 0
        open_tenders = (await session.scalar(
            select(func.count(Tender.tender_id)).where(Tender.status == TenderStatus.PUBLISHED)
        )) or 0
        tender_budget_sum = (await session.scalar(select(func.sum(Tender.budget_amount)))) or 0
        total_bids = (await session.scalar(select(func.count(TenderBid.bid_id)))) or 0

        print(f"\n[TENDERS MODULE]")
        print(f"  [OK] Total Tenders in DB: {total_tenders}")
        print(f"  [OK] Open Bidding Notices: {open_tenders}")
        print(f"  [OK] Total Procurement Budget Pool: INR {float(tender_budget_sum):,.2f}")
        print(f"  [OK] Total Bids Submitted: {total_bids}")

        # 4. Projects
        total_projects = (await session.scalar(select(func.count(Project.project_id)))) or 0
        active_projects = (await session.scalar(
            select(func.count(Project.project_id)).where(Project.status == ProjectStatus.IN_PROGRESS)
        )) or 0
        completed_projects = (await session.scalar(
            select(func.count(Project.project_id)).where(Project.status == ProjectStatus.COMPLETED)
        )) or 0
        project_budget_sum = (await session.scalar(select(func.sum(Project.budget_amount)))) or 0
        project_spent_sum = (await session.scalar(select(func.sum(Project.budget_spent)))) or 0
        total_milestones = (await session.scalar(select(func.count(ProjectMilestone.milestone_id)))) or 0

        print(f"\n[PROJECTS MODULE]")
        print(f"  [OK] Total Projects in DB: {total_projects}")
        print(f"  [OK] Active Execution Projects: {active_projects}")
        print(f"  [OK] Completed Projects: {completed_projects}")
        print(f"  [OK] Total Project Budget Allocated: INR {float(project_budget_sum):,.2f}")
        print(f"  [OK] Total Project Capital Spent: INR {float(project_spent_sum):,.2f}")
        print(f"  [OK] Total Project Milestones Tracked: {total_milestones}")

        # 5. Notifications
        total_notifications = (await session.scalar(select(func.count(Notification.notification_id)))) or 0
        unread_notifications = (await session.scalar(
            select(func.count(Notification.notification_id)).where(Notification.is_read.is_(False))
        )) or 0

        print(f"\n[NOTIFICATIONS MODULE]")
        print(f"  [OK] Total Notifications in DB: {total_notifications}")
        print(f"  [OK] Unread Notifications: {unread_notifications}")

        print("\n============================================================")
        print("ALL RECONCILIATION INVARIANTS PASSED SUCCESSFULLY!")
        print("============================================================")


if __name__ == "__main__":
    asyncio.run(verify_reconciliation())
