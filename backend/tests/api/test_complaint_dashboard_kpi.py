import time
from datetime import datetime, timezone
from sqlalchemy import event

from app.db.enums import ComplaintStatus, UserRole
from app.db.models.complaint import Complaint, ComplaintLocation
from tests.conftest import create_category, create_citizen, make_headers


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
    }
