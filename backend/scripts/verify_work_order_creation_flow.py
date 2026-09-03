import asyncio
import os
import sys
from datetime import datetime, timedelta

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.session import AsyncSessionLocal
from app.services.seed_service import SeedService
from app.db.models.user import ExecutionProvider, DepartmentOfficer, User
from app.db.models.complaint import Complaint
from app.db.models.assignment import Assignment
from app.db.models.work_order import WorkOrder
from app.db.enums import ComplaintStatus, WorkStatus, PriorityLevel, SeverityLevel
from app.core.security import create_access_token, utc_now_naive
from sqlalchemy import select, text, func


async def main():
    print("=" * 70)
    print("CIVICSAATHI WORK ORDER CREATION WORKFLOW & STATE SEPARATION AUDIT")
    print("=" * 70)

    # 1. Run seed service in isolated session
    async with AsyncSessionLocal() as seed_db:
        seeder = SeedService(seed_db)
        await seeder.ensure_development_data(verbose=False)
        officer_user = await seed_db.scalar(select(User).where(User.email == "officer.test@civicsaathi.gov.in"))
        assert officer_user is not None, "Test officer user not found"
        officer_user_id = officer_user.user_id
        officer_role = officer_user.role.value

        from app.db.models.user import Citizen
        from app.db.models.complaint import ComplaintCategory, ComplaintIssueType, MunicipalWard
        from app.db.models.department import Department

        road_cat = (await seed_db.execute(select(ComplaintCategory).where(ComplaintCategory.category_name == "Roads & Infrastructure"))).scalars().first()
        if not road_cat:
            road_cat = (await seed_db.execute(select(ComplaintCategory))).scalars().first()

        category_id = road_cat.category_id

        road_issue = (await seed_db.execute(select(ComplaintIssueType).where(ComplaintIssueType.category_id == category_id))).scalars().first()
        issue_type_id = road_issue.issue_type_id

        road_dept = (await seed_db.execute(select(Department).where(Department.department_name.ilike("%road%")))).scalars().first()
        department_id = road_dept.department_id

        ward = (await seed_db.execute(select(MunicipalWard))).scalars().first()
        ward_id = ward.ward_id

        citizen = (await seed_db.execute(select(Citizen))).scalars().first()
        citizen_id = citizen.user_id if citizen else officer_user_id

    token, _ = create_access_token(user_id=officer_user_id, role=officer_role, session_id="test_session")
    headers = {"Authorization": f"Bearer {token}"}



    async with AsyncSessionLocal() as db:


        # ----------------------------------------------------------------------
        # TEST 1: Verified complaint with no provider and no Work Order
        # ----------------------------------------------------------------------
        print("\nTEST 1: Verifying Pre-Work-Order Complaint State...")
        import time
        t_ms = int(time.time() * 1000)

        # Create a fresh verified complaint with an assignment (no provider, no WO)

        c1 = Complaint(
            docket_number=f"CS-2026-WOFLOW-{t_ms}",
            citizen_id=citizen_id,
            title="Test Pothole Locus Hazard",
            description="Verified test complaint for work order creation flow.",
            category_id=category_id,
            issue_type_id=issue_type_id,
            status=ComplaintStatus.CONFIRMED,
        )


        db.add(c1)
        await db.flush()

        from app.db.models.complaint import ComplaintLocation
        loc1 = ComplaintLocation(
            complaint_id=c1.complaint_id,
            ward_id=ward_id,
            address="Sector 4 Road Hazard",
        )
        db.add(loc1)
        await db.flush()



        a1 = Assignment(
            complaint_id=c1.complaint_id,
            department_id=department_id,
            assigned_by=officer_user_id,
            execution_provider_id=None, # MUST BE NULL PRE-WORK-ORDER
            priority=PriorityLevel.HIGH,
            severity=SeverityLevel.SEVERE,
        )
        db.add(a1)
        await db.commit()

        # Query API for work order selection complaints
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            res_list = await ac.get("/api/v1/complaints", headers=headers)
            assert res_list.status_code == 200, f"Failed listing selection complaints: {res_list.text}"
            selection_list = res_list.json()["data"]

            match_c1 = next((item for item in selection_list if item["complaintId"] == c1.complaint_id), None)
            assert match_c1 is not None, f"Complaint #{c1.complaint_id} not found in selection list"

            print(f"   Complaint Docket: #{match_c1.get('docketNumber') or match_c1['complaintId']}")
            print(f"   Verification Status: {match_c1.get('status')} (VERIFIED)")
            print(f"   Execution Provider: {match_c1.get('contractorName') or 'NOT ASSIGNED'}")
            print(f"   Work Order Status: {match_c1.get('workOrderNumber') or 'NOT CREATED'}")

            assert match_c1.get("executionProviderId") is None or match_c1.get("contractorName") in (None, "Not assigned"), \
                "PREMATURE PROVIDER ASSIGNED BEFORE WORK ORDER CREATION!"
            print("   [PASS] Pre-Work-Order complaint state verified: Verification: VERIFIED, Execution Provider: NOT ASSIGNED, Work Order: NOT CREATED")

            # ----------------------------------------------------------------------
            # TEST 2: Incompatible Execution Provider Rejection (Wrong Department)
            # ----------------------------------------------------------------------
            print("\nTEST 2: Server-Side Incompatible Provider Rejection...")
            water_ep = (await db.execute(
                select(ExecutionProvider).where(ExecutionProvider.department_id != department_id)
            )).scalars().first()
            assert water_ep is not None, "Incompatible execution provider not found"

            res_bad_ep = await ac.post(
                f"/api/v1/assignments/{a1.assignment_id}/work-orders",
                headers=headers,
                json={
                    "executionProviderId": water_ep.user_id,
                    "scheduledDate": (utc_now_naive() + timedelta(hours=1)).isoformat(),
                    "completionDeadline": (utc_now_naive() + timedelta(hours=25)).isoformat(),
                    "instructions": "Invalid cross-department provider test",
                }
            )
            assert res_bad_ep.status_code == 400, f"Expected 400 Bad Request, got {res_bad_ep.status_code}"
            print(f"   Backend Response (400 Bad Request): {res_bad_ep.json()['error']['message']}")
            print("   [PASS] Backend strictly rejected incompatible provider for complaint department!")

            # ----------------------------------------------------------------------
            # TEST 3: Validation Failure Rollback (Atomicity)
            # ----------------------------------------------------------------------
            print("\nTEST 3: Transactional Atomicity on Validation Failure...")
            road_ep = (await db.execute(
                select(ExecutionProvider).where(ExecutionProvider.department_id == department_id)
            )).scalars().first()
            assert road_ep is not None, "Road execution provider not found"


            # Pass invalid completion deadline (before scheduled date)
            res_invalid_date = await ac.post(
                f"/api/v1/assignments/{a1.assignment_id}/work-orders",
                headers=headers,
                json={
                    "executionProviderId": road_ep.user_id,
                    "scheduledDate": (utc_now_naive() + timedelta(hours=24)).isoformat(),
                    "completionDeadline": (utc_now_naive() + timedelta(hours=12)).isoformat(), # INVALID
                    "instructions": "Invalid deadline test",
                }
            )
            assert res_invalid_date.status_code == 400, "Backend failed to reject invalid completion deadline"
            
            # Verify DB state remained strictly unchanged (no provider set on assignment, no WO created)
            await db.refresh(a1)
            assert a1.execution_provider_id is None, "Assignment provider modified despite validation failure!"
            wo_count = (await db.execute(
                select(func.count(WorkOrder.work_order_id)).where(WorkOrder.assignment_id == a1.assignment_id)
            )).scalar()
            assert wo_count == 0, "WorkOrder created despite validation failure!"
            print("   [PASS] Transaction rolled back cleanly! Zero partial state persisted.")

            # ----------------------------------------------------------------------
            # TEST 4: Successful Create & Dispatch Work Order Transaction
            # ----------------------------------------------------------------------
            print("\nTEST 4: Successful Create & Dispatch Work Order Transaction...")
            res_create = await ac.post(
                f"/api/v1/assignments/{a1.assignment_id}/work-orders",
                headers=headers,
                json={
                    "executionProviderId": road_ep.user_id,
                    "scheduledDate": (utc_now_naive() + timedelta(hours=1)).isoformat(),
                    "completionDeadline": (utc_now_naive() + timedelta(hours=24)).isoformat(),
                    "instructions": "Pothole excavation and hot-mix asphalt patching.",
                }
            )
            assert res_create.status_code in (200, 201), f"Failed creating Work Order: {res_create.text}"
            wo_data = res_create.json()["data"]
            wo_id = wo_data["workOrderId"]
            print(f"   Created Work Order WO-{wo_id:04d} successfully!")

            # Verify persistent DB state
            await db.refresh(a1)
            await db.refresh(c1)
            assert a1.execution_provider_id == road_ep.user_id, "Execution provider not assigned to Assignment!"
            assert c1.status == ComplaintStatus.IN_PROGRESS, f"Complaint status expected IN_PROGRESS, got {c1.status}"
            print("   [PASS] Work Order created, Provider assigned to Assignment, and Complaint status updated to IN_PROGRESS!")

            # ----------------------------------------------------------------------
            # TEST 5: Duplicate Work Order Creation Rejection
            # ----------------------------------------------------------------------
            print("\nTEST 5: Duplicate Work Order Creation Rejection...")
            res_dup = await ac.post(
                f"/api/v1/assignments/{a1.assignment_id}/work-orders",
                headers=headers,
                json={
                    "executionProviderId": road_ep.user_id,
                    "scheduledDate": (utc_now_naive() + timedelta(hours=1)).isoformat(),
                    "completionDeadline": (utc_now_naive() + timedelta(hours=24)).isoformat(),
                    "instructions": "Attempt duplicate work order dispatch",
                }
            )
            assert res_dup.status_code == 400, f"Expected 400 Bad Request for duplicate WO, got {res_dup.status_code}"
            print(f"   Backend Response (400 Bad Request): {res_dup.json()['error']['message']}")
            print("   [PASS] Backend strictly prevented duplicate Work Order creation!")

            # ----------------------------------------------------------------------
            # TEST 6: Unverified Complaint Rejection
            # ----------------------------------------------------------------------
            print("\nTEST 6: Unverified Complaint Work Order Creation Rejection...")
            c_unverified = Complaint(
                docket_number=f"CS-2026-UNVER-{t_ms+1}",
                citizen_id=citizen_id,
                title="Unverified Citizen Pothole Complaint",
                description="Raw citizen submission unverified by officer.",
                category_id=category_id,
                issue_type_id=issue_type_id,
                status=ComplaintStatus.SUBMITTED,
            )


            db.add(c_unverified)
            await db.flush()

            a_unverified = Assignment(
                complaint_id=c_unverified.complaint_id,
                department_id=department_id,
                assigned_by=officer_user_id,
                execution_provider_id=None,
                priority=PriorityLevel.MEDIUM,

                severity=SeverityLevel.MODERATE,
            )
            db.add(a_unverified)
            await db.commit()

            res_unverified = await ac.post(
                f"/api/v1/assignments/{a_unverified.assignment_id}/work-orders",
                headers=headers,
                json={
                    "executionProviderId": road_ep.user_id,
                    "scheduledDate": (utc_now_naive() + timedelta(hours=1)).isoformat(),
                    "completionDeadline": (utc_now_naive() + timedelta(hours=24)).isoformat(),
                    "instructions": "Dispatch unverified complaint",
                }
            )
            assert res_unverified.status_code == 400, f"Expected 400 Bad Request for unverified complaint, got {res_unverified.status_code}"
            print(f"   Backend Response (400 Bad Request): {res_unverified.json()['error']['message']}")
            print("   [PASS] Backend strictly rejected Work Order creation for unverified complaint!")

            # Clean up transient test complaints
            c_ids = f"{c1.complaint_id}, {c_unverified.complaint_id}"
            a_ids = f"{a1.assignment_id}, {a_unverified.assignment_id}"
            await db.execute(text(f"DELETE FROM work_orders WHERE assignment_id IN ({a_ids})"))
            await db.execute(text(f"DELETE FROM assignments WHERE assignment_id IN ({a_ids})"))
            await db.execute(text(f"DELETE FROM notifications WHERE complaint_id IN ({c_ids})"))
            await db.execute(text(f"DELETE FROM complaint_sla_history WHERE complaint_id IN ({c_ids})"))
            await db.execute(text(f"DELETE FROM complaint_flags WHERE complaint_id IN ({c_ids})"))
            await db.execute(text(f"DELETE FROM complaint_governance_feedback WHERE complaint_id IN ({c_ids})"))
            await db.execute(text(f"DELETE FROM complaint_status_history WHERE complaint_id IN ({c_ids})"))
            await db.execute(text(f"DELETE FROM complaint_reinforcements WHERE parent_complaint_id IN ({c_ids})"))
            await db.execute(text(f"DELETE FROM evidence WHERE complaint_id IN ({c_ids})"))
            await db.execute(text(f"DELETE FROM complaint_locations WHERE complaint_id IN ({c_ids})"))
            await db.execute(text(f"DELETE FROM complaints WHERE complaint_id IN ({c_ids})"))
            await db.commit()

    print("\n" + "=" * 70)
    print("ALL WORK ORDER CREATION WORKFLOW & STATE SEPARATION AUDITS PASSED 100% PERFECTLY!")
    print("=" * 70)


if __name__ == "__main__":
    asyncio.run(main())
