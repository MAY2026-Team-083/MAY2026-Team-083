import time
from datetime import datetime, timezone
from sqlalchemy import event

from app.db.enums import ComplaintStatus, UserRole
from app.db.models.complaint import Complaint, ComplaintLocation
from tests.conftest import create_category, create_citizen, create_department, make_headers


async def test_complaint_dashboard_summary_kpi_query_count_and_correctness(client, db_session, test_engine):
    """Verify that GET /api/v1/complaints/dashboard-summary:
    1. Returns 100% correct values for total, resolved, pending, inProgress, newThisMonth, resolutionRatePct.
    2. Executes only 1 single SQL query on complaints (via FILTER conditional aggregation) instead of 5 separate queries.
    """
    citizen = await create_citizen(db_session, email="kpi_test@example.com")
    category = await create_category(db_session)

    now = datetime.now(timezone.utc)
    this_month_date = now.replace(day=1, hour=12, minute=0, second=0, microsecond=0).replace(tzinfo=None)

    # Insert 4 complaints with different statuses and dates
    # 1. RESOLVED (this month)
    c1 = Complaint(
        docket_number="CS-2026-900001",
        citizen_id=citizen.user_id,
        category_id=category.category_id,
        title="Resolved complaint",
        status=ComplaintStatus.RESOLVED,
        submission_date=this_month_date,
    )
    # 2. IN_PROGRESS (this month)
    c2 = Complaint(
        docket_number="CS-2026-900002",
        citizen_id=citizen.user_id,
        category_id=category.category_id,
        title="In progress complaint",
        status=ComplaintStatus.IN_PROGRESS,
        submission_date=this_month_date,
    )
    # 3. SUBMITTED (this month)
    c3 = Complaint(
        docket_number="CS-2026-900003",
        citizen_id=citizen.user_id,
        category_id=category.category_id,
        title="Submitted complaint",
        status=ComplaintStatus.SUBMITTED,
        submission_date=this_month_date,
    )
    # 4. CLOSED (old date)
    c4 = Complaint(
        docket_number="CS-2026-900004",
        citizen_id=citizen.user_id,
        category_id=category.category_id,
        title="Old closed complaint",
        status=ComplaintStatus.CLOSED,
        submission_date=datetime(2025, 1, 15, 10, 0, 0),
    )
    db_session.add_all([c1, c2, c3, c4])
    await db_session.flush()

    for c in [c1, c2, c3, c4]:
        db_session.add(ComplaintLocation(complaint_id=c.complaint_id, is_gps_captured=False))

    await db_session.commit()

    # Track SQL execution
    queries = []

    def before_cursor_execute(conn, cursor, statement, parameters, context, executemany):
        if "FROM complaints" in statement:
            queries.append(statement)

    listener_target = test_engine.sync_engine
    event.listen(listener_target, "before_cursor_execute", before_cursor_execute)

    try:
        resp = await client.get(
            "/api/v1/complaints/dashboard-summary",
            headers=make_headers(citizen.user_id, UserRole.CITIZEN),
        )
    finally:
        event.remove(listener_target, "before_cursor_execute", before_cursor_execute)

    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]

    # Verify query count optimization: exactly 1 complaint table query
    assert len(queries) == 1, f"Expected 1 SQL query for complaints, got {len(queries)}: {queries}"
    assert "FILTER" in queries[0], "Query should use SQL FILTER clauses for conditional aggregation"

    # Expected values:
    # total = 4
    # resolved = 2 (c1: RESOLVED, c4: CLOSED)
    # inProgress = 1 (c2: IN_PROGRESS)
    # pending = 2 (c2: IN_PROGRESS, c3: SUBMITTED) -> SUBMITTED, CONFIRMED, IN_PROGRESS, ASSIGNED
    # newThisMonth = 3 (c1, c2, c3 submitted this month)
    # resolutionRatePct = (2 / 4 * 100) = 50.0

    assert data["total"] == 4
    assert data["resolved"] == 2
    assert data["inProgress"] == 1
    assert data["pending"] == 2
    assert data["newThisMonth"] == 3
    assert data["resolutionRatePct"] == 50.0
    assert data["avgResolutionDays"] is None


async def test_empty_complaint_dataset_summary(client, db_session):
    """Verify that an empty database returns 0s without errors."""
    citizen = await create_citizen(db_session, email="empty_kpi@example.com")
    resp = await client.get(
        "/api/v1/complaints/dashboard-summary",
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data == {
        "total": 0,
        "resolved": 0,
        "inProgress": 0,
        "pending": 0,
        "newThisMonth": 0,
        "resolutionRatePct": 0.0,
        "avgResolutionDays": None,
        "activeInArea": 0,
        "location": {
            "city": None,
            "state": None,
            "ward": None,
            "latitude": None,
            "longitude": None,
        },
        "weather": None,
    }


async def test_kpi_dashboard_overdue_count_department_filtering(client, db_session):
    """Verify that GET /api/v1/dashboards/kpi:
    1. Returns total overdueCount across departments when no departmentId filter is passed to Analyst.
    2. Scopes overdueCount to department A when departmentId=A is requested.
    3. Scopes overdueCount to department B when departmentId=B is requested.
    4. Excludes closed or non-overdue complaints.
    """
    from datetime import timedelta
    from app.core.cache import dashboard_cache
    from app.core.security import utc_now_naive
    from app.db.models.assignment import Assignment
    from app.db.models.department import Department
    from app.db.models.policy import SLAPolicy

    dashboard_cache.clear()

    analyst = await create_citizen(db_session, email="analyst_kpi@example.com")
    category = await create_category(db_session)

    dept_a = await create_department(db_session, name="Dept A KPI")
    dept_b = await create_department(db_session, name="Dept B KPI")

    policy = SLAPolicy(category_id=category.category_id, threshold_days=2)
    db_session.add(policy)
    await db_session.flush()

    old_submission = utc_now_naive() - timedelta(days=10)

    # c1: Dept A overdue
    c1 = Complaint(
        docket_number="CS-2026-990001",
        citizen_id=analyst.user_id,
        category_id=category.category_id,
        title="Dept A Overdue",
        status=ComplaintStatus.ASSIGNED,
        submission_date=old_submission,
    )
    # c2: Dept B overdue
    c2 = Complaint(
        docket_number="CS-2026-990002",
        citizen_id=analyst.user_id,
        category_id=category.category_id,
        title="Dept B Overdue",
        status=ComplaintStatus.IN_PROGRESS,
        submission_date=old_submission,
    )
    # c3: Dept A closed (NOT overdue)
    c3 = Complaint(
        docket_number="CS-2026-990003",
        citizen_id=analyst.user_id,
        category_id=category.category_id,
        title="Dept A Closed",
        status=ComplaintStatus.CLOSED,
        submission_date=old_submission,
    )
    db_session.add_all([c1, c2, c3])
    await db_session.flush()

    a1 = Assignment(complaint_id=c1.complaint_id, department_id=dept_a.department_id)
    a2 = Assignment(complaint_id=c2.complaint_id, department_id=dept_b.department_id)
    a3 = Assignment(complaint_id=c3.complaint_id, department_id=dept_a.department_id)
    db_session.add_all([a1, a2, a3])
    await db_session.commit()

    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)

    # 1. Global KPI (no filter) -> overdueCount = 2 (c1, c2)
    dashboard_cache.clear()
    resp_global = await client.get("/api/v1/dashboards/kpi", headers=headers)
    assert resp_global.status_code == 200
    assert resp_global.json()["data"]["overdueCount"] == 2

    # 2. Dept A KPI -> overdueCount = 1 (c1 only)
    dashboard_cache.clear()
    resp_dept_a = await client.get(f"/api/v1/dashboards/kpi?departmentId={dept_a.department_id}", headers=headers)
    assert resp_dept_a.status_code == 200
    assert resp_dept_a.json()["data"]["overdueCount"] == 1

    # 3. Dept B KPI -> overdueCount = 1 (c2 only)
    dashboard_cache.clear()
    resp_dept_b = await client.get(f"/api/v1/dashboards/kpi?departmentId={dept_b.department_id}", headers=headers)
    assert resp_dept_b.status_code == 200
    assert resp_dept_b.json()["data"]["overdueCount"] == 1


async def test_department_officer_cannot_override_department_id_kpi(client, db_session):
    """Verify that a Department Officer requesting another department's ID in Query params
    is still strictly scoped to their OWN department's KPI data.
    """
    from datetime import timedelta
    from app.core.cache import dashboard_cache
    from app.core.security import utc_now_naive
    from app.db.models.assignment import Assignment
    from app.db.models.policy import SLAPolicy
    from tests.conftest import create_officer

    dashboard_cache.clear()

    category = await create_category(db_session)
    dept_own = await create_department(db_session, name="Own Dept")
    dept_other = await create_department(db_session, name="Other Dept")

    citizen = await create_citizen(db_session, email="complaint_citizen@example.com")
    officer = await create_officer(db_session, department=dept_own, email="officer_kpi@example.com")

    policy = SLAPolicy(category_id=category.category_id, threshold_days=2)
    db_session.add(policy)
    await db_session.flush()

    old_submission = utc_now_naive() - timedelta(days=10)

    # c_own: Own Dept overdue
    c_own = Complaint(
        docket_number="CS-2026-990011",
        citizen_id=citizen.user_id,
        category_id=category.category_id,
        title="Own Dept Overdue",
        status=ComplaintStatus.ASSIGNED,
        submission_date=old_submission,
    )
    # c_other_1 & c_other_2: Other Dept overdue (2 records)
    c_other_1 = Complaint(
        docket_number="CS-2026-990012",
        citizen_id=citizen.user_id,
        category_id=category.category_id,
        title="Other Dept Overdue 1",
        status=ComplaintStatus.IN_PROGRESS,
        submission_date=old_submission,
    )
    c_other_2 = Complaint(
        docket_number="CS-2026-990013",
        citizen_id=citizen.user_id,
        category_id=category.category_id,
        title="Other Dept Overdue 2",
        status=ComplaintStatus.IN_PROGRESS,
        submission_date=old_submission,
    )
    db_session.add_all([c_own, c_other_1, c_other_2])
    await db_session.flush()

    a1 = Assignment(complaint_id=c_own.complaint_id, department_id=dept_own.department_id)
    a2 = Assignment(complaint_id=c_other_1.complaint_id, department_id=dept_other.department_id)
    a3 = Assignment(complaint_id=c_other_2.complaint_id, department_id=dept_other.department_id)
    db_session.add_all([a1, a2, a3])
    await db_session.commit()

    headers = make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)

    # Officer attempts to request Other Dept's ID: should still receive ONLY Own Dept (1 overdue)
    dashboard_cache.clear()
    resp = await client.get(f"/api/v1/dashboards/kpi?departmentId={dept_other.department_id}", headers=headers)
    assert resp.status_code == 200
    assert resp.json()["data"]["overdueCount"] == 1
    assert resp.json()["data"]["totalComplaints"] == 1
