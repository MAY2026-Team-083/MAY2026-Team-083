# 11. Reporting & Analytics — APIs

See `00-README.md` for conventions.

Component purpose (§11): operational dashboards and analytical reports, on-demand or scheduled
(`ReportSchedule`, executed by the Celery + Redis scheduled job runner —
`03_HLD_Civic_Saathi.md` Data Access Layer).

**Traces to (component-level):** LLD `Report`, `ReportSchedule` · ERD `reports`, `report_schedules`

---

## POST /reports

Generate a report on demand.

**Auth:** `GOVERNMENT_ANALYST` (all report types) · `DEPARTMENT_OFFICER` (own-department
performance metrics only — §11 "Department Officer — own-department performance metrics
(read-only)"; `403` if `reportType` requires cross-department data and caller is an officer)

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| reportType | ReportType | yes | see `00-enums.md` for the 8 values |
| timePeriod | string | yes | e.g. `"2026-Q2"`, `"2026-06"` |
| exportFormat | ExportFormat | yes | `PDF` or `EXCEL` |
| departmentId | int | no | required (and forced to caller's own) when the caller is a `DEPARTMENT_OFFICER` |

**Response — 201:**
```json
{
  "data": {
    "reportId": 55, "reportType": "DEPARTMENT_PERFORMANCE", "timePeriod": "2026-Q2",
    "exportFormat": "PDF", "generatedAt": "ISO-8601", "downloadUrl": null
  }
}
```
`downloadUrl` is `null` until generation completes (async job); poll `GET /reports/{reportId}`.

**Traces to:** LLD `GovernmentAnalyst.generateReport()`, `Report.generate()` · ERD `reports`

---

## GET /reports/{reportId}

**Auth:** the generating user; `GOVERNMENT_ANALYST`

**Response — 200:** same shape as create; `downloadUrl` populated once ready

**Traces to:** LLD `Report` · ERD `reports`

---

## GET /reports

List previously generated reports.

**Auth:** `GOVERNMENT_ANALYST` (all) · `DEPARTMENT_OFFICER` (own-department reports only)

**Query params:** `reportType`, `dateFrom`/`dateTo`, `page`, `pageSize`

**Response — 200:** `data`: array of report summaries; `meta`: pagination

**Traces to:** LLD `Report` · ERD `reports`

---

## GET /reports/{reportId}/export

Download the generated file (`Report.exportPDF()` / `Report.exportExcel()`).

**Auth:** same as `GET /reports/{reportId}`

**Response — 200:** binary stream, `Content-Type: application/pdf` or
`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`

**Errors:** `409` report not yet generated (`downloadUrl` still null)

**Traces to:** LLD `Report.exportPDF()`, `Report.exportExcel()` · ERD `reports.export_format`

---

## POST /report-schedules

Schedule recurring report delivery (Story 4.6 — weekly/monthly KPI reports).

**Auth:** `GOVERNMENT_ANALYST`

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| reportId | int | yes | template report whose `reportType`/`exportFormat`/scope gets re-run each cycle |
| frequency | Frequency | yes | `WEEKLY` or `MONTHLY` |
| enabled | boolean | no | default `true` |

**Response — 201:**
```json
{ "data": { "scheduleId": 12, "reportId": 55, "frequency": "WEEKLY", "nextRun": "ISO-8601", "enabled": true } }
```

**Traces to:** LLD `ReportSchedule.schedule()` · ERD `report_schedules`; executed by the Celery +
Redis job runner (`03_HLD_Civic_Saathi.md`)

---

## GET /report-schedules

**Auth:** `GOVERNMENT_ANALYST`

**Response — 200:** `data`: array of schedules

**Traces to:** LLD `ReportSchedule` · ERD `report_schedules`

---

## PATCH /report-schedules/{scheduleId}

Update frequency or pause/resume.

**Auth:** `GOVERNMENT_ANALYST`

**Request body** (all optional): `frequency`, `enabled`

**Response — 200:** updated schedule

**Traces to:** LLD `ReportSchedule` · ERD `report_schedules`

---

## DELETE /report-schedules/{scheduleId}

Cancel a schedule (`ReportSchedule.cancel()`).

**Auth:** `GOVERNMENT_ANALYST`

**Response — 204:** no body

**Traces to:** LLD `ReportSchedule.cancel()` · ERD `report_schedules`

---

## GET /dashboards/kpi

Live KPI dashboard (Story 4.1) — computed on read, not a stored `Report` row.

**Auth:** `GOVERNMENT_ANALYST`; `DEPARTMENT_OFFICER` (own department, via `departmentId` query
param forced to self)

**Query params:** `departmentId` (optional), `dateFrom`/`dateTo`

**Response — 200:**
```json
{
  "data": {
    "totalComplaints": 1345, "resolvedThisPeriod": 890, "avgResolutionDays": 4.2,
    "overdueCount": 23, "byCategory": [ { "categoryId": 4, "count": 120 } ]
  }
}
```

**Traces to:** LLD `Report --> Complaint`, `Report --> WorkOrder`, `Report --> Department` (read
aggregations, no `Report` row persisted) · ERD `complaints`, `work_orders`, `departments`
