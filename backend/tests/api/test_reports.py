from app.db.enums import UserRole
from tests.conftest import create_analyst, create_citizen, create_officer, create_department, make_headers


async def test_analyst_can_generate_and_export_report(client, db_session):
    analyst = await create_analyst(db_session)
    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)

    created = await client.post(
        "/api/v1/reports",
        json={"reportType": "COMPLAINT_SUMMARY", "timePeriod": "2026-Q2", "exportFormat": "CSV"},
        headers=headers,
    )
    assert created.status_code == 201, created.text
    body = created.json()["data"]
    assert body["downloadUrl"] is not None  # synchronous generation, no polling needed

    export = await client.get(f"/api/v1/reports/{body['reportId']}/export", headers=headers)
    assert export.status_code == 200
    assert export.headers["content-type"].startswith("text/csv")


async def test_officer_cannot_generate_reports(client, db_session):
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    resp = await client.post(
        "/api/v1/reports",
        json={"reportType": "DEPARTMENT_PERFORMANCE", "timePeriod": "2026-06", "exportFormat": "CSV"},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    # Schema-consistency simplification (reports.generated_by is a NOT NULL FK
    # to government_analysts) — see misc/gaps/assumption_tobe_takecared.md.
    assert resp.status_code == 403


async def test_report_schedule_crud(client, db_session):
    analyst = await create_analyst(db_session)
    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)
    report = (
        await client.post(
            "/api/v1/reports",
            json={"reportType": "SLA_COMPLIANCE", "timePeriod": "2026-Q2", "exportFormat": "CSV"},
            headers=headers,
        )
    ).json()["data"]

    schedule = await client.post(
        "/api/v1/report-schedules", json={"reportId": report["reportId"], "frequency": "WEEKLY"}, headers=headers
    )
    assert schedule.status_code == 201
    schedule_body = schedule.json()["data"]
    assert schedule_body["enabled"] is True
    assert schedule_body["nextRun"] is not None

    disabled = await client.patch(
        f"/api/v1/report-schedules/{schedule_body['scheduleId']}", json={"enabled": False}, headers=headers
    )
    assert disabled.json()["data"]["enabled"] is False
    assert disabled.json()["data"]["nextRun"] is None

    deleted = await client.delete(f"/api/v1/report-schedules/{schedule_body['scheduleId']}", headers=headers)
    assert deleted.status_code == 204


async def test_kpi_dashboard_accessible_to_officer_own_department(client, db_session):
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    resp = await client.get(
        "/api/v1/dashboards/kpi", headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)
    )
    assert resp.status_code == 200
    body = resp.json()["data"]
    assert "totalComplaints" in body
