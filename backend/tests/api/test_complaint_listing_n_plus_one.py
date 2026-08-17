from sqlalchemy import event

from app.db.enums import ComplaintStatus, UserRole
from app.db.models.complaint import Complaint, ComplaintLocation
from tests.conftest import create_category, create_citizen, make_headers


async def _seed_complaints(db_session, citizen, category, count: int):
    complaints = []
    for i in range(count):
        c = Complaint(
            docket_number=f"CS-2026-N1-{i:04d}",
            citizen_id=citizen.user_id,
            category_id=category.category_id,
            title=f"Complaint {i}",
            status=ComplaintStatus.SUBMITTED,
        )
        db_session.add(c)
        await db_session.flush()
        db_session.add(ComplaintLocation(complaint_id=c.complaint_id, is_gps_captured=False))
        complaints.append(c)
    await db_session.commit()
    return complaints


async def test_complaint_listing_query_count_is_constant(client, db_session, test_engine):
    """Verify that GET /api/v1/complaints query count is O(1) and does NOT scale with N (disproving N+1)."""
    citizen = await create_citizen(db_session, email="n1_proof@example.com")
    category = await create_category(db_session, name="N1 Category")
    await _seed_complaints(db_session, citizen, category, 10)

    # Function to measure query count for a given page size
    async def get_query_count_for_page_size(page_size: int) -> int:
        queries = []

        def before_cursor_execute(conn, cursor, statement, parameters, context, executemany):
            if "FROM complaints" in statement:
                queries.append(statement)

        listener_target = test_engine.sync_engine
        event.listen(listener_target, "before_cursor_execute", before_cursor_execute)

        try:
            resp = await client.get(
                f"/api/v1/complaints?pageSize={page_size}",
                headers=make_headers(citizen.user_id, UserRole.CITIZEN),
            )
            assert resp.status_code == 200, resp.text
            assert len(resp.json()["data"]) == page_size
        finally:
            event.remove(listener_target, "before_cursor_execute", before_cursor_execute)

        return len(queries)

    count_for_1 = await get_query_count_for_page_size(1)
    count_for_5 = await get_query_count_for_page_size(5)
    count_for_10 = await get_query_count_for_page_size(10)

    # Query count against complaints table must be constant regardless of page size
    assert count_for_1 == 2, f"Expected 2 SQL queries for complaints (1 count + 1 items), got {count_for_1}"
    assert count_for_5 == 2, f"Expected 2 SQL queries for complaints (1 count + 1 items), got {count_for_5}"
    assert count_for_10 == 2, f"Expected 2 SQL queries for complaints (1 count + 1 items), got {count_for_10}"
    assert count_for_1 == count_for_5 == count_for_10, "Query count must not grow with number of complaints"
