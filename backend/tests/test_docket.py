from datetime import datetime, timezone

from app.services import docket


async def test_first_docket_number_is_sequence_one(db_session):
    year = datetime.now(timezone.utc).year
    candidate = await docket.next_candidate(db_session)
    assert candidate == f"CS-{year}-000001"


async def test_next_candidate_accounts_for_existing_complaints(db_session):
    from tests.conftest import create_category, create_citizen
    from app.db.models.complaint import Complaint, ComplaintLocation
    from app.db.enums import ComplaintStatus

    citizen = await create_citizen(db_session)
    category = await create_category(db_session)

    year = datetime.now(timezone.utc).year
    complaint = Complaint(
        docket_number=f"CS-{year}-000001",
        citizen_id=citizen.user_id,
        category_id=category.category_id,
        title="Pothole",
        description="A pothole",
        status=ComplaintStatus.SUBMITTED,
    )
    db_session.add(complaint)
    await db_session.flush()
    db_session.add(ComplaintLocation(complaint_id=complaint.complaint_id, is_gps_captured=False))
    await db_session.commit()

    candidate = await docket.next_candidate(db_session)
    assert candidate == f"CS-{year}-000002"
