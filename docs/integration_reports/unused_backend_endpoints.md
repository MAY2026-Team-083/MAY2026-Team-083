# Unused Backend Endpoints Audit Report

This document lists all 18 backend endpoints that currently have no corresponding frontend caller in `frontend/frontend_code/src/`.

---

## Unused Backend Endpoints Inventory

| Router File | Endpoint | Method | Purpose | Why Unused in Frontend |
|---|---|---|---|---|
| `users.py:30` | `GET /api/v1/users/{user_id}` | `GET` | View user profile by ID | Frontend only fetches current user via `/users/me`. |
| `work_order_batches.py:13` | `POST /api/v1/work-order-batches` | `POST` | Batch creation for field work | UI does not yet render batch clustering tool. |
| `work_order_batches.py:28` | `GET /api/v1/work-order-batches/{batch_id}` | `GET` | Get work order batch detail | UI does not yet render batch detail page. |
| `work_order_batches.py:36` | `PUT /api/v1/work-order-batches/{id}/work-orders/{wo_id}` | `PUT` | Add WO to batch | Batch management UI component pending. |
| `work_order_batches.py:50` | `DELETE /api/v1/work-order-batches/{id}/work-orders/{wo_id}` | `DELETE` | Remove WO from batch | Batch management UI component pending. |
| `reports.py:36` | `GET /api/v1/reports/{report_id}` | `GET` | Get single report meta | Reports page uses listing and direct export. |
| `reports.py:69` | `POST /api/v1/report-schedules` | `POST` | Schedule recurring report | Report schedule UI components pending. |
| `reports.py:80` | `GET /api/v1/report-schedules` | `GET` | List report schedules | Report schedule UI components pending. |
| `reports.py:90` | `PATCH /api/v1/report-schedules/{schedule_id}` | `PATCH` | Update report schedule | Report schedule UI components pending. |
| `reports.py:100` | `DELETE /api/v1/report-schedules/{schedule_id}` | `DELETE` | Delete report schedule | Report schedule UI components pending. |
| `escalations.py:46` | `GET /api/v1/sla-policies/{policy_id}` | `GET` | Get single SLA policy detail | SLA page uses table list. |
| `escalations.py:62` | `GET /api/v1/sla-policies/{policy_id}/overdue-complaints` | `GET` | List overdue complaints by policy | SLA detail panel pending. |
| `escalations.py:70` | `GET /api/v1/sla-policies/{policy_id}/chronic-complaints` | `GET` | List chronic complaints by policy | SLA detail panel pending. |
| `locations.py:33` | `GET /api/v1/complaints/{complaint_id}/location` | `GET` | Get complaint location | Embedded inside complaint detail object. |
| `locations.py:41` | `PUT /api/v1/complaints/{complaint_id}/location` | `PUT` | Update complaint location | GIS map marker edit tool pending. |
| `locations.py:52` | `POST /api/v1/locations/reverse-geocode` | `POST` | Reverse geocode lat/lng | Citizen submission uses auto-GPS. |
| `locations.py:58` | `POST /api/v1/locations/validate` | `POST` | Validate ward & district | Form uses dropdown selects. |
| `media.py:45` | `GET /api/v1/media/{media_id}` | `GET` | Get single media record | Complaint detail lists all media array. |
