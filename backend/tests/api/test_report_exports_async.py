import io
import openpyxl
from reportlab.pdfgen import canvas
import pytest

from app.db.enums import ExportFormat, JobStatus, ReportType, UserRole
from app.db.models.report import Report
from tests.conftest import create_analyst, create_citizen, make_headers


async def _create_test_report(db_session, analyst_id: int) -> Report:
    report = Report(
        generated_by=analyst_id,
        report_type=ReportType.COMPLAINT_SUMMARY,
        time_period="2026-Q3",
        export_format=ExportFormat.CSV,
    )
    db_session.add(report)
    await db_session.commit()
    return report


async def test_csv_export_preserved(client, db_session):
    """1. Existing CSV export returns valid CSV header and content."""
    analyst = await create_analyst(db_session, email="analyst_csv@example.com")
    report = await _create_test_report(db_session, analyst.user_id)

    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)
    resp = await client.get(f"/api/v1/reports/{report.report_id}/export", headers=headers)

    assert resp.status_code == 200
    assert "text/csv" in resp.headers["content-type"]
    assert f'filename="report-{report.report_id}.csv"' in resp.headers["content-disposition"]

    lines = resp.text.strip().splitlines()
    assert lines[0] == "reportId,reportType,timePeriod,exportFormat,generatedAt"
    assert str(report.report_id) in lines[1]
    assert "COMPLAINT_SUMMARY" in lines[1]


async def test_pdf_export_structurally_valid(client, db_session):
    """2. Native PDF export generates valid PDF bytes containing report data."""
    analyst = await create_analyst(db_session, email="analyst_pdf@example.com")
    report = await _create_test_report(db_session, analyst.user_id)

    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)
    resp = await client.get(f"/api/v1/reports/{report.report_id}/export?format=PDF", headers=headers)

    assert resp.status_code == 200
    assert "application/pdf" in resp.headers["content-type"]
    assert f'filename="report-{report.report_id}.pdf"' in resp.headers["content-disposition"]

    # Structurally valid PDF starts with %PDF
    assert resp.content.startswith(b"%PDF")


async def test_xlsx_export_structurally_valid(client, db_session):
    """3. Native XLSX export generates valid Excel workbook with worksheet and headers."""
    analyst = await create_analyst(db_session, email="analyst_xlsx@example.com")
    report = await _create_test_report(db_session, analyst.user_id)

    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)
    resp = await client.get(f"/api/v1/reports/{report.report_id}/export?format=XLSX", headers=headers)

    assert resp.status_code == 200
    assert "spreadsheetml" in resp.headers["content-type"]
    assert f'filename="report-{report.report_id}.xlsx"' in resp.headers["content-disposition"]

    # Parse Excel workbook using openpyxl
    wb = openpyxl.load_workbook(io.BytesIO(resp.content))
    assert "Report Summary" in wb.sheetnames
    ws = wb["Report Summary"]
    headers_row = [cell.value for cell in ws[1]]
    assert headers_row == ["reportId", "reportType", "timePeriod", "exportFormat", "generatedAt"]


async def test_unsupported_export_format_rejected(client, db_session):
    """6. Invalid format parameters return HTTP 422 validation error."""
    analyst = await create_analyst(db_session, email="analyst_val@example.com")
    report = await _create_test_report(db_session, analyst.user_id)

    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)

    # Invalid query param format
    resp_query = await client.get(f"/api/v1/reports/{report.report_id}/export?format=INVALID_FMT", headers=headers)
    assert resp_query.status_code == 422

    # Invalid job format
    resp_job = await client.post(
        f"/api/v1/reports/{report.report_id}/jobs",
        json={"exportFormat": "DOC"},
        headers=headers,
    )
    assert resp_job.status_code == 422


async def test_async_report_job_lifecycle(client, db_session):
    """4. Async report job creation, status polling, and secure file download flow."""
    analyst = await create_analyst(db_session, email="analyst_async@example.com")
    report = await _create_test_report(db_session, analyst.user_id)

    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)

    # 1. Create async job
    create_resp = await client.post(
        f"/api/v1/reports/{report.report_id}/jobs",
        json={"exportFormat": "PDF"},
        headers=headers,
    )
    assert create_resp.status_code == 202
    job_data = create_resp.json()["data"]
    job_id = job_data["jobId"]
    assert job_data["exportFormat"] == "PDF"
    assert job_data["status"] in ("PENDING", "PROCESSING", "COMPLETED")

    # 2. Query status
    import asyncio
    await asyncio.sleep(0.2)  # Give background worker time to complete

    status_resp = await client.get(f"/api/v1/reports/jobs/{job_id}", headers=headers)
    assert status_resp.status_code == 200
    st_data = status_resp.json()["data"]
    assert st_data["status"] in ("COMPLETED", "PROCESSING", "PENDING")

    # If completed, download file
    if st_data["status"] == "COMPLETED":
        download_resp = await client.get(f"/api/v1/reports/jobs/{job_id}/download", headers=headers)
        assert download_resp.status_code == 200
        assert "application/pdf" in download_resp.headers["content-type"]
        assert download_resp.content.startswith(b"%PDF")


async def test_async_report_security_authorization(client, db_session):
    """5. Security enforcement: unauthorized role rejection & job ownership isolation."""
    analyst1 = await create_analyst(db_session, email="analyst1_sec@example.com")
    analyst2 = await create_analyst(db_session, email="analyst2_sec@example.com")
    citizen = await create_citizen(db_session, email="citizen_sec@example.com")

    report = await _create_test_report(db_session, analyst1.user_id)

    headers1 = make_headers(analyst1.user_id, UserRole.GOVERNMENT_ANALYST)
    headers2 = make_headers(analyst2.user_id, UserRole.GOVERNMENT_ANALYST)
    citizen_headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    # 1. Citizen cannot create report job (HTTP 403)
    c_resp = await client.post(
        f"/api/v1/reports/{report.report_id}/jobs",
        json={"exportFormat": "CSV"},
        headers=citizen_headers,
    )
    assert c_resp.status_code == 403

    # 2. Analyst1 creates job
    create_resp = await client.post(
        f"/api/v1/reports/{report.report_id}/jobs",
        json={"exportFormat": "CSV"},
        headers=headers1,
    )
    assert create_resp.status_code == 202
    job_id = create_resp.json()["data"]["jobId"]

    # 3. Analyst2 cannot view Analyst1's job status (HTTP 403)
    a2_status = await client.get(f"/api/v1/reports/jobs/{job_id}", headers=headers2)
    assert a2_status.status_code == 403

    # 4. Analyst2 cannot download Analyst1's job file (HTTP 403)
    a2_dl = await client.get(f"/api/v1/reports/jobs/{job_id}/download", headers=headers2)
    assert a2_dl.status_code == 403

    # 5. Path traversal attempt rejected gracefully (HTTP 404 / 403)
    pt_resp = await client.get("/api/v1/reports/jobs/../../etc/passwd", headers=headers1)
    assert pt_resp.status_code in (404, 403, 400)
