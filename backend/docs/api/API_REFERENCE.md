# CivicSaathi Backend — API Reference

Base URL (local dev): `http://127.0.0.1:8000`. All endpoints below are
mounted under `/api/v1` except `GET /health`, which is a plain root-level
liveness check with no auth and no envelope.

## Conventions

- **Casing:** all request/response JSON is **camelCase**. Field names in the
  tables below are exactly what to send/expect on the wire.
- **Success envelopes:**
  - Single resource: `{"data": { ... }}`
  - Paginated list: `{"data": [ ... ], "meta": {"page": 1, "pageSize": 20, "totalItems": 42, "totalPages": 3}}`
  - A few endpoints return `204 No Content` (no body) or a raw file download
    (noted explicitly where that's the case).
- **Error envelope:** `{"error": {"code": "...", "message": "...", "details": {...}}}`
  - `404` — resource not found
  - `409` — conflict / invalid state transition (e.g. trying to verify a
    work order that hasn't been completed yet)
  - `403` — forbidden (wrong role or not authorized for this resource)
  - `401` — unauthorized (missing/invalid/expired access token)
  - `422` — validation error (bad request body)
  - `400` — bad request
- **Auth:** send `Authorization: Bearer <accessToken>` on every request
  except `POST /auth/login`, `POST /auth/token/refresh`, `POST /users/register`,
  `POST /auth/password/forgot`, `POST /auth/password/reset`, and `GET /health`.
  Access tokens expire in 30 minutes; use the refresh endpoint with the
  `refreshToken` (valid 14 days) to get a new pair before then. There is no
  automatic retry-on-401 — the client is responsible for calling refresh and
  retrying the original request.
- **Roles:** `CITIZEN`, `DEPARTMENT_OFFICER`, `EXECUTION_PROVIDER`,
  `GOVERNMENT_ANALYST`. Where a table says "Any", the endpoint only requires
  a valid access token, no specific role.

---

## Auth (`/api/v1/auth`)

| Method & Path | Role | Description | Request Body | Response (`data`) |
|---|---|---|---|---|
| `POST /auth/login` | none | Exchange email/password for an access + refresh token pair. | `email`, `password` | `{accessToken, refreshToken, expiresAt, user: {userId, fullName, email, role, status}}` |
| `POST /auth/logout` | Any | Invalidate the current session's refresh token. | — | `204 No Content` |
| `POST /auth/token/refresh` | none | Exchange a valid refresh token for a new access + refresh pair (rotates the refresh token). | `refreshToken` | same shape as login |
| `GET /auth/me` | Any | Get the authenticated user's identity summary. | — | `{userId, fullName, email, role, status}` |
| `POST /auth/password/forgot` | none | Request a password-reset token be issued for the given email. | `email` | `202 Accepted`, no body |
| `POST /auth/password/reset` | none | Complete a password reset using the token from the forgot-password step. | `resetToken`, `newPassword` (min 8 chars) | `204 No Content` |

## Users (`/api/v1/users`)

| Method & Path | Role | Description | Request Body | Response (`data`) |
|---|---|---|---|---|
| `POST /users/register` | none | Register a new citizen account. | `fullName`, `email`, `phoneNumber`, `password` (min 8), `address?`, `ward?` | `{userId, customerRef, email, role}` |
| `GET /users/me` | Any | Get the authenticated user's full profile. | — | `UserProfile` |
| `GET /users/{userId}` | Any | Get another user's profile (visibility rules apply based on requester's role). | — | `UserProfile` |
| `PATCH /users/{userId}` | Any (self or privileged) | Update profile fields. | `fullName?`, `phoneNumber?`, `address?`, `ward?`, `designation?`, `status?` | `UserProfile` |
| `PATCH /users/{userId}/password` | Any (self or privileged) | Change a user's password. | `currentPassword`, `newPassword` (min 8) | `204 No Content` |

`UserProfile` shape: common fields `{userId, fullName, email, phoneNumber, role, status, createdAt}`, plus one role-specific block (others come back `null`):
- Citizen: `{address, ward, customerRef}`
- Department officer / government analyst: `{employeeId, designation, departmentId, jurisdiction}`
- Execution provider: `{providerId, providerType, organizationName, specialization}`

## Departments (`/api/v1/departments`)

| Method & Path | Role | Description | Request Body | Response (`data`) |
|---|---|---|---|---|
| `POST /departments` | `GOVERNMENT_ANALYST` | Create a department. | `departmentName`, `description?`, `email?`, `contactNumber?` | `DepartmentResponse` |
| `GET /departments` | Any | List departments (paginated). | — | `DepartmentResponse[]` |
| `GET /departments/{id}` | Any | Get a single department. | — | `DepartmentResponse` |
| `PATCH /departments/{id}` | `GOVERNMENT_ANALYST` | Update department details. | any subset of the create fields | `DepartmentResponse` |
| `POST /departments/{id}/officers` | `GOVERNMENT_ANALYST` | Create a department-officer account under this department. | `fullName`, `email`, `phoneNumber`, `employeeId`, `designation?`, `temporaryPassword` (min 8) | `{userId, employeeId, departmentId, email}` |
| `GET /departments/{id}/officers` | Any | List officers belonging to a department. | — | `OfficerSummary[]{userId, fullName, employeeId, designation}` |
| `DELETE /departments/{id}/officers/{userId}` | `GOVERNMENT_ANALYST` | Deactivate an officer's account. | — | `204 No Content` |

`DepartmentResponse`: `{departmentId, departmentName, description, email, contactNumber}`.

## Categories (`/api/v1/categories`)

| Method & Path | Role | Description | Request Body | Response (`data`) |
|---|---|---|---|---|
| `GET /categories` | Any | List all complaint categories, for populating pickers/filters. | — | `CategoryResponse[]{categoryId, categoryName}` |
| `POST /categories` | `GOVERNMENT_ANALYST` | Create a new complaint category. | `categoryName` (min 1 char) | `CategoryResponse` |

## Complaints (`/api/v1/complaints`)

| Method & Path | Role | Description | Request Body | Response (`data`) |
|---|---|---|---|---|
| `POST /complaints` | `CITIZEN` | Submit a new complaint with its location. | `title`, `description`, `categoryId?`, `location: {latitude, longitude, address?, ward?, district?, isGpsCaptured}` | `ComplaintResponse` |
| `GET /complaints` | Any | List/search complaints (paginated). | query: `status?`, `categoryId?`, `ward?`, `citizenId?`, `departmentId?`, `dateFrom?`, `dateTo?` | `ComplaintResponse[]` |
| `GET /complaints/{id}` | Any | Get a single complaint. | — | `ComplaintResponse` |
| `PATCH /complaints/{id}` | Any (ownership-checked) | Edit a complaint's title/description/category. | `title?`, `description?`, `categoryId?` | `ComplaintResponse` |
| `GET /complaints/{id}/history` | Any | Get the full status-change history of a complaint. | — | `ComplaintStatusHistoryItem[]{historyId, oldStatus, newStatus, remarks, updatedBy, updatedAt}` |
| `POST /complaints/{id}/confirm` | `DEPARTMENT_OFFICER` | Officer confirms a submitted complaint (and optionally reassigns its category), moving it toward assignment. | `categoryId?`, `remarks?` | `ComplaintResponse` |
| `POST /complaints/{id}/reopen` | Any | Reopen a previously closed complaint as a new linked complaint. Requires the original to be `CLOSED`. | `remarks?` | `ComplaintResponse` (the new complaint) |
| `POST /complaints/{id}/close` | `DEPARTMENT_OFFICER` | Close a complaint. Requires it to be `VERIFIED`. | — | `{complaintId, status, resolutionDate}` |

`ComplaintResponse`: `{complaintId, docketNumber, parentTicketNumber, citizenId, categoryId, title, description, status, submissionDate, resolutionDate}`.

Complaint status values: `SUBMITTED`, `ACKNOWLEDGED`, `UNDER_REVIEW`,
`CONFIRMED`, `ASSIGNED`, `IN_PROGRESS`, `RESOLVED`, `VERIFIED`, `CLOSED`,
`REOPENED`.

## Locations

| Method & Path | Role | Description | Request Body | Response (`data`) |
|---|---|---|---|---|
| `GET /complaints/{id}/location` | Any (ownership) | Get a complaint's location. | — | `LocationResponse` |
| `PUT /complaints/{id}/location` | Any (ownership) | Set/update a complaint's location. | `latitude`, `longitude`, `address?`, `ward?`, `district?`, `isGpsCaptured` | `LocationResponse` |
| `POST /locations/reverse-geocode` | Any | Look up address/ward/district from coordinates. Uses Google Maps Reverse Geocoding when `GEOCODING_API_KEY` is configured; gracefully falls back to null fields when unconfigured. | `latitude`, `longitude` | `{address, ward, district}` |
| `POST /locations/validate` | Any | Check whether a ward/district pair is valid. **Currently only checks the fields are non-empty**, no real administrative-boundary list is checked against. | `ward`, `district` | `{valid, reason?}` |

`LocationResponse`: `{locationId, complaintId, latitude, longitude, address, ward, district, isGpsCaptured}`.

## Media

| Method & Path | Role | Description | Request (multipart/form-data) | Response (`data`) |
|---|---|---|---|---|
| `POST /complaints/{id}/media` | Any (ownership) | Upload a photo/video/document as complaint evidence. | `file` (binary), `mediaType` (`TEXT\|IMAGE\|VIDEO\|DOCUMENT\|AUDIO`), `remarks?` | `MediaResponse` |
| `GET /complaints/{id}/media` | Any | List all media attached to a complaint. | — | `MediaResponse[]` |
| `GET /media/{id}` | Any (ownership) | Get a single media item. | — | `MediaResponse` |
| `DELETE /media/{id}` | Any (ownership) | Delete a media item. | — | `204 No Content` |

`MediaResponse`: `{mediaId, complaintId, mediaUrl, mediaType, uploadedAt, uploadedBy}`.

## Assignments

| Method & Path | Role | Description | Request Body | Response (`data`) |
|---|---|---|---|---|
| `POST /complaints/{id}/assignments` | `DEPARTMENT_OFFICER` | Assign a complaint to a department. | `departmentId`, `role` (`OWNER\|SUPPORT`), `priority`, `severity`, `completionDeadline?` | `AssignmentResponse` |
| `GET /complaints/{id}/assignments` | Any | List all department assignments for a complaint. | — | `AssignmentResponse[]` |
| `PATCH /assignments/{id}` | `DEPARTMENT_OFFICER` | Reassign or update assignment details. | `departmentId?`, `priority?`, `severity?`, `completionDeadline?` | `AssignmentResponse` |
| `DELETE /assignments/{id}` | `DEPARTMENT_OFFICER` | Remove an assignment. | — | `204 No Content` |

`AssignmentResponse`: `{assignmentId, complaintId, departmentId, role, priority, severity, assignedBy, assignedDate, completionDeadline}`.

Priority values: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`. Severity values: `MINOR`, `MODERATE`, `MAJOR`, `SEVERE`.

## Work Orders

| Method & Path | Role | Description | Request Body | Response (`data`) |
|---|---|---|---|---|
| `POST /assignments/{id}/work-orders` | `DEPARTMENT_OFFICER` | Dispatch work to an execution provider for an assignment. Moves the complaint to `IN_PROGRESS`. | `executionProviderId`, `scheduledDate?`, `completionDeadline?`, `instructions?` | `WorkOrderResponse` |
| `GET /work-orders/{id}` | Any | Get a single work order. | — | `WorkOrderResponse` |
| `GET /work-orders` | Any | List/search work orders (paginated). | query: `executionProviderId?`, `workStatus?`, `overdue?` | `WorkOrderResponse[]` |
| `PATCH /work-orders/{id}` | `EXECUTION_PROVIDER` | Provider self-reports progress on assigned work. | `workStatus?`, `scheduledDate?` | `WorkOrderResponse` |
| `POST /work-orders/{id}/completion-proof` | `EXECUTION_PROVIDER` | Submit before/after evidence that work is done. Only valid while `IN_PROGRESS`; moves the complaint to `RESOLVED`. | multipart: `after_file` (binary), `remarks?` | `VerificationResponse` |
| `GET /work-orders/{id}/verification` | Any | Get the verification record for a work order. | — | `VerificationResponse` |
| `POST /work-orders/{id}/verify` | `DEPARTMENT_OFFICER` | Officer approves the submitted completion proof. Moves the complaint to `VERIFIED`. | `remarks?` | `VerificationResponse` |
| `POST /work-orders/{id}/return` | `DEPARTMENT_OFFICER` | Officer rejects the completion proof and sends it back for rework. | `remarks` (required, min 1 char) | `VerificationResponse` |

`WorkOrderResponse`: `{workOrderId, assignmentId, executionProviderId, workOrderBatchId, workStatus, scheduledDate, completionDeadline, instructions, completedAt}`. Work-order status values: `PENDING`, `SCHEDULED`, `IN_PROGRESS`, `COMPLETED`, `RETURNED`, `CANCELLED`.

`VerificationResponse`: `{verificationId, workOrderId, complaintId, beforeEvidenceId, afterEvidenceId, finalDecision, decidedBy, decidedAt, createdAt}`. Final-decision values: `PENDING`, `APPROVED`, `REJECTED`, `REWORK_REQUIRED`.

## Work Order Batches (`/api/v1/work-order-batches`)

| Method & Path | Role | Description | Request Body | Response (`data`) |
|---|---|---|---|---|
| `POST /work-order-batches` | `DEPARTMENT_OFFICER` | Group nearby work orders into a single site-visit batch. | `centerLatitude`, `centerLongitude`, `radiusMeters`, `plannedVisitDate?` | `WorkOrderBatchResponse` |
| `GET /work-order-batches/{id}` | Any (ownership) | Get a batch and its work orders. | — | `WorkOrderBatchResponse` |
| `PUT /work-order-batches/{id}/work-orders/{workOrderId}` | `DEPARTMENT_OFFICER` | Add a work order into a batch. | — | `204 No Content` |
| `DELETE /work-order-batches/{id}/work-orders/{workOrderId}` | `DEPARTMENT_OFFICER` | Remove a work order from a batch. | — | `204 No Content` |

`WorkOrderBatchResponse`: `{batchId, centerLatitude, centerLongitude, radiusMeters, plannedVisitDate, workOrders: WorkOrderResponse[]}`.

## Notifications (`/api/v1/notifications`)

| Method & Path | Role | Description | Request | Response (`data`) |
|---|---|---|---|---|
| `GET /notifications` | Any | List the authenticated user's notifications (paginated). | query: `isRead?`, `eventType?` | `NotificationResponse[]` |
| `GET /notifications/{id}` | Any (ownership) | Get a single notification. | — | `NotificationResponse` |
| `PATCH /notifications/{id}/read` | Any | Mark one notification as read. | — | `204 No Content` |
| `PATCH /notifications/read-all` | Any | Mark all of the user's notifications as read. | — | `204 No Content` |

`NotificationResponse`: `{notificationId, complaintId, eventType, channel, message, isRead, deliveryStatus, deliveryAttempts, lastDeliveryError, sentAt}`. Event types: `COMPLAINT_SUBMITTED`, `COMPLAINT_ASSIGNED`, `WORK_ORDER_CREATED`, `PROGRESS_UPDATED`, `COMPLAINT_VERIFIED`, `COMPLAINT_CLOSED`, `ESCALATION_GENERATED`. Channels: `IN_APP`, `EMAIL`, `SMS`, `PUSH`. Delivery Statuses: `PENDING`, `PROCESSING`, `SENT`, `FAILED`.

## Reports & Dashboards

| Method & Path | Role | Description | Request | Response (`data`) |
|---|---|---|---|---|
| `POST /reports` | `GOVERNMENT_ANALYST` | Generate a report. Runs synchronously — the download is ready immediately, there's no "generating" state to poll for. | `reportType`, `timePeriod`, `exportFormat` (`PDF\|CSV\|XLSX`), `departmentId?` | `ReportResponse` |
| `GET /reports/{id}` | `GOVERNMENT_ANALYST` | Get a single report's metadata. | — | `ReportResponse` |
| `GET /reports` | `GOVERNMENT_ANALYST` | List generated reports (paginated). | query: `reportType?`, `dateFrom?`, `dateTo?` | `ReportResponse[]` |
| `GET /reports/{id}/export` | `GOVERNMENT_ANALYST` | Download the report file. Supports `?format=CSV\|PDF\|XLSX`. Returns native PDF, Excel workbook, or CSV file. | query: `format?` | raw file download (`text/csv`, `application/pdf`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`) |
| `POST /reports/{id}/jobs` | `GOVERNMENT_ANALYST` | Request asynchronous report generation. | `exportFormat` (`CSV\|PDF\|XLSX`) | `ReportJobResponse` (`202 Accepted`) |
| `GET /reports/jobs/{job_id}` | `GOVERNMENT_ANALYST` | Query status of an asynchronous report generation job. Enforces requester ownership check. | — | `ReportJobResponse` |
| `GET /reports/jobs/{job_id}/download` | `GOVERNMENT_ANALYST` | Securely download completed report file. Enforces requester ownership check. | — | raw file download |
| `POST /report-schedules` | `GOVERNMENT_ANALYST` | Schedule a report to regenerate on a recurring basis. | `reportId`, `frequency` (`DAILY\|WEEKLY\|MONTHLY\|QUARTERLY`), `enabled` (default true) | `ReportScheduleResponse` |
| `GET /report-schedules` | `GOVERNMENT_ANALYST` | List all report schedules (flat array, not paginated). | — | `ReportScheduleResponse[]` |
| `PATCH /report-schedules/{id}` | `GOVERNMENT_ANALYST` | Update a schedule's frequency or enabled state. | `frequency?`, `enabled?` | `ReportScheduleResponse` |
| `DELETE /report-schedules/{id}` | `GOVERNMENT_ANALYST` | Delete a report schedule. | — | `204 No Content` |
| `GET /dashboards/kpi` | Any | Get aggregated KPI metrics for the dashboard. | query: `departmentId?`, `dateFrom?`, `dateTo?` | `KpiDashboardResponseData` |

`ReportResponse`: `{reportId, reportType, timePeriod, exportFormat, generatedAt, downloadUrl}`. `ReportScheduleResponse`: `{scheduleId, reportId, frequency, nextRun, enabled}`. `KpiDashboardResponseData`: `{totalComplaints, resolvedThisPeriod, avgResolutionDays, overdueCount, byCategory: [{categoryId, count}]}`.

**Note:** report generation/viewing endpoints (`POST/GET /reports*`) are restricted to `GOVERNMENT_ANALYST` only — department officers cannot generate or view reports through these endpoints, even for their own department. Use `GET /dashboards/kpi` for officer-facing dashboard data instead (it supports department-scoped filtering).

## SLA Policies (`/api/v1/sla-policies`)

| Method & Path | Role | Description | Request | Response (`data`) |
|---|---|---|---|---|
| `POST /sla-policies` | `GOVERNMENT_ANALYST` | Create an SLA policy for a category. | `categoryId`, `thresholdDays`, `recurrenceCount` (default 3), `recurrenceWindowDays` (default 180) | `SLAPolicyResponse` |
| `GET /sla-policies` | Any | List SLA policies (paginated). | query: `categoryId?` | `SLAPolicyResponse[]` |
| `GET /sla-policies/{id}` | Any | Get a single SLA policy. | — | `SLAPolicyResponse` |
| `PATCH /sla-policies/{id}` | `GOVERNMENT_ANALYST` | Update an SLA policy's thresholds. | `thresholdDays?`, `recurrenceCount?`, `recurrenceWindowDays?` | `SLAPolicyResponse` |
| `GET /sla-policies/{id}/overdue-complaints` | Any | List complaints that have breached this policy's threshold. | — | `OverdueComplaintItem[]{complaintId, docketNumber, daysOpen, thresholdDays}` |
| `GET /sla-policies/{id}/chronic-complaints` | Any | List recurring/chronic complaints matching this policy's recurrence rule. This is a read-only computation and does not itself generate an escalation notification. | — | `ChronicComplaintItem[]{rootDocketNumber, occurrenceCount, windowDays}` |

`SLAPolicyResponse`: `{policyId, categoryId, thresholdDays, recurrenceCount, recurrenceWindowDays, createdBy, createdAt}`.

---

## AI (`/api/v1/ai`) — Gemini-backed, not in the original 12-file API catalogue

Standalone endpoints, not wired into any complaint/verification flow (see
the "AI category suggestion"/"AI resolution scoring" placeholder rows below
— those are a separate, still-unimplemented internal seam). Both require an
authenticated user, no extra role restriction. Neither persists anything to
the database.

| Method & Path | Role | Description | Request Body | Response (`data`) |
|---|---|---|---|---|
| `POST /ai/classify-department` | Any | Classify a complaint against the live `departments` table. | `complaintMessage` | `{departmentId, departmentName, confidencePercentage, reasoning, matchedKnownDepartment}` |
| `POST /ai/verify-resolution` | Any | Compare a citizen's "before" photo + complaint against an officer's "after" photo + clearance message. | multipart: `complaint_message`, `clearance_message?`, `image_complaint` (file), `image_resolution` (file) | `{confidencePercentage, observationMessage, beforePhoto: {isGenuine, missingOrUnclear}, afterPhoto: {...}, clearanceMessage: {...}}` |

Requires `GEMINI_API_KEY` in `backend/.env`; see
[`backend/README.md`](../../README.md#ai-endpoints-appapiv1aipy) and
[`misc/api/GEMINI_AI_ENDPOINTS_MANUAL_TESTING.md`](../../../misc/api/GEMINI_AI_ENDPOINTS_MANUAL_TESTING.md)
for setup and curl examples.

## Features not yet fully implemented

These endpoints exist and respond with the documented shape, but the
underlying capability is a placeholder rather than a real implementation:

| Feature | Where | Current behavior |
|---|---|---|
| Reverse geocoding | `POST /locations/reverse-geocode` | Configurable Google Maps API integration; gracefully returns null fields when `GEOCODING_API_KEY` is not present |
| Location validation | `POST /locations/validate` | Only checks fields are non-empty; not checked against a real administrative-boundary list |
| AI category suggestion | happens internally during `POST /complaints` | Always produces no suggestion; not connected to a real classification model |
| AI resolution scoring | happens internally during `POST /work-orders/{id}/completion-proof` | Always produces no score; not connected to a real image-comparison model |
| Forced password change for new officers | `POST /departments/{id}/officers` | The temporary password works indefinitely; officers are never prompted to change it on first login |
| Async report generation | `POST /reports/{id}/jobs` | Implemented; provides asynchronous job status tracking (`PENDING` → `PROCESSING` → `COMPLETED` / `FAILED`) and secure download |
| PDF/XLSX report export | `GET /reports/{id}/export` | Implemented; generates native PDF (ReportLab), Excel workbook (OpenPyXL), and CSV exports |
| Escalation notifications for chronic complaints | `GET /sla-policies/{id}/chronic-complaints` | Read-only; does not create an `ESCALATION_GENERATED` notification on its own |
| Email/SMS notification delivery | all notification-producing actions | Notifications are only ever delivered via the `IN_APP` channel |
| Guest citizen submissions | not available | Only registered citizens can submit complaints; there is no anonymous/guest submission path |
| Tenders / Projects management | not available | No endpoints exist for this area yet |
| Cancelling a work order | not available | The work order lifecycle supports a `CANCELLED` status internally, but no endpoint currently sets it |

## Known limitations

- Access tokens expire in 30 minutes with no automatic refresh — clients
  must handle 401s by calling the refresh endpoint themselves.
  Password-reset tokens are held in server memory and do not survive a
  server restart.
- Report generation and viewing (`/reports*`) is restricted to
  `GOVERNMENT_ANALYST` accounts only, even for a department officer's own
  department's reports.
- `GET /dashboards/kpi`'s `overdueCount` is computed globally and does not
  respect the `departmentId`/date-range filters that the rest of the response
  does.
- Some business rules (e.g. one "owner" department per complaint, an officer
  only acting on their own department's assignments) are enforced at the
  application level rather than by database constraints.
