from datetime import datetime, timedelta, timezone

from app.db.enums import ComplaintStatus, UserRole
from app.db.models.complaint import Complaint, ComplaintLocation
from tests.conftest import create_analyst, create_category, create_citizen, make_headers


async def test_analyst_can_create_and_read_sla_policy(client, db_session):
    category = await create_category(db_session)
    analyst = await create_analyst(db_session)
    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)

    created = await client.post(
        "/api/v1/sla-policies",
        json={"categoryId": category.category_id, "thresholdDays": 15},
        headers=headers,
    )
    assert created.status_code == 201, created.text
    body = created.json()["data"]
    assert body["recurrenceCount"] == 3
    assert body["recurrenceWindowDays"] == 180

    fetched = await client.get(f"/api/v1/sla-policies/{body['policyId']}", headers=headers)
    assert fetched.status_code == 200


async def test_overdue_complaints_flagged_past_threshold(client, db_session):
    category = await create_category(db_session)
    citizen = await create_citizen(db_session)
    analyst = await create_analyst(db_session)
    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)

    policy_resp = await client.post(
        "/api/v1/sla-policies", json={"categoryId": category.category_id, "thresholdDays": 5}, headers=headers
    )
    policy_id = policy_resp.json()["data"]["policyId"]

    old_date = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=10)
    complaint = Complaint(
        docket_number="CS-2020-999999",
        citizen_id=citizen.user_id,
        category_id=category.category_id,
        title="Old complaint",
        description="Been open a while.",
        status=ComplaintStatus.ASSIGNED,
        submission_date=old_date,
    )
    db_session.add(complaint)
    await db_session.flush()
    db_session.add(ComplaintLocation(complaint_id=complaint.complaint_id, is_gps_captured=False))
    await db_session.commit()

    overdue = await client.get(f"/api/v1/sla-policies/{policy_id}/overdue-complaints", headers=headers)
    assert overdue.status_code == 200
    dockets = [c["docketNumber"] for c in overdue.json()["data"]]
    assert "CS-2020-999999" in dockets


async def test_chronic_complaints_endpoint_returns_list(client, db_session):
    category = await create_category(db_session)
    analyst = await create_analyst(db_session)
    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)

    policy_resp = await client.post(
        "/api/v1/sla-policies", json={"categoryId": category.category_id, "thresholdDays": 15}, headers=headers
    )
    policy_id = policy_resp.json()["data"]["policyId"]

    resp = await client.get(f"/api/v1/sla-policies/{policy_id}/chronic-complaints", headers=headers)
    assert resp.status_code == 200
    assert resp.json()["data"] == []
