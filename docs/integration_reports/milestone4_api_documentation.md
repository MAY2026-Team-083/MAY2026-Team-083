# CivicSaathi — Milestone 4 API Documentation & Coverage Report

This document outlines the scope, baseline, and integration status of the APIs introduced or reactivated in Milestone 4, including the official user story traceability matrix.

---

## 1. Scope
The scope of Milestone 4 is to finalize the API surface of CivicSaathi, ensuring full documentation, alignment with design documents, and integration readiness between the frontend client and FastAPI backend.

---

## 2. Milestone 3 Baseline
The Milestone 3 baseline established the core grievance flow including Citizen login/registration, complaint submission, assignments, and basic work order lists.

---

## 3. Definition of "True New API"
A **true new API** in Milestone 4 is defined as an endpoint that did not exist in any form during Milestone 3 (either as an active route or a disabled stub). APIs that were present in Milestone 3 but underwent contract changes (such as route parameter adjustments or body schema changes) are classified as *modified* rather than *new*. Similarly, APIs that were temporarily deactivated and subsequently reactivated are not classified as *true new*.

---

## 4. List of the 10 True-New APIs

The following 10 APIs represent the primary Milestone 4 API set:

1. `POST /api/v1/ai/classify-department`
2. `POST /api/v1/ai/verify-resolution`
3. `GET /api/v1/work-orders/dashboard-summary`
4. `GET /api/v1/complaints/officer-dashboard-summary`
5. `GET /api/v1/complaints/my`
6. `PUT /api/v1/complaints/{complaint_id}`
7. `POST /api/v1/notifications/mark-all-read`
8. `GET /api/v1/notifications/summary`
9. `GET /api/v1/notifications/unread-count`
10. `GET /api/v1/users/execution-providers`

---

## 5. Restored/Reactivated APIs
The following APIs represent endpoints that have been restored/reactivated in Milestone 4, but do not qualify as "true new":
* `/api/v1/analytics/*` (Analytics dashboards and reports)
* `/api/v1/tenders` (Tender listings/contracts)
* `/api/v1/tenders/{tender_id}` (Tender details)
* `/api/v1/complaints/dashboard-summary` (Citizen landing dashboard counts)

---

## 6. Existing Modified APIs
The following endpoints were modified in their contract or behavior in Milestone 4, but were already baseline APIs:
* `POST /api/v1/work-orders/{work_order_id}/completion-proof` (Adjusted to support file uploads under `after_file`)
* `POST /api/v1/work-orders/{work_order_id}/verify` (Aligned to accept CamelModel validation body)
* `POST /api/v1/work-orders/{work_order_id}/return` (Differentiated route path for returning work orders)

---

## 7. Backend Implementation Summary
The backend is built using **FastAPI** + **SQLAlchemy** + **PostgreSQL**.
* AI endpoints invoke the `GeminiService` which communicates with Google Gemini APIs for text classification and photographic proof verification.
* Notification endpoints manage reading state transitions in the database using async session transactions.
* Work Order and Complaint dashboards run aggregation queries to fetch live pending, overdue, and efficiency metrics.

---

## 8. OpenAPI Coverage
All 10 true-new endpoints are fully defined in `openapi.yaml`. Each path includes:
* HTTP methods, tags, summaries, and descriptions
* Security requirements (`HTTPBearer` authentication guard)
* Request bodies (JSON payload schemas or multipart/form-data)
* Success envelopes and standardized error envelopes (`ErrorEnvelope`)
* Explicit references to their corresponding Milestone 1 user stories

---

## 9. Frontend Integration Status
All 10 true-new APIs have been integrated into the frontend modules. Hardcoded UI fallbacks are wired to consume live responses.
* The citizen complaint flow uses `/complaints/my` to list user grievances.
* The complaint form uses the AI endpoint `/ai/classify-department` to auto-suggest categories.
* The execution provider views use `/work-orders/dashboard-summary` to display card count data.
* The officer views fetch live contractors using `/users/execution-providers` and verify work order completion photos using `/ai/verify-resolution`.
* Notifications use the summary, unread-count, and mark-all-read endpoints.

---

## 10. User Story Mapping Table
See [m4_api_user_story_mapping.md](./m4_api_user_story_mapping.md) for the complete tracing matrix.

---

## 11. Error-Handling Status
The APIs utilize a standardized response structure.
* **Success Envelope:** `{ "data": { ... } }`
* **Error Envelope:** `{ "success": false, "message": "Human readable error message.", "errorCode": "MACHINE_ERROR_CODE", "details": null }`
* HTTP Status Codes conform to standard conventions: `200` (OK), `201` (Created), `204` (No Content), `400` (Bad Request), `401` (Unauthorized), `403` (Forbidden), `404` (Not Found), `422` (Validation Error).

---

## 12. Known Limitations
* AI endpoints require upstream connection to the Gemini API; when offline, mock services or error messages are returned.
* The local Postgres database and Dockerized services must be active to process database-dependent requests.

---

## 13. Milestone 4 Completion Checklist

| Deliverable | Status | Comments |
| :--- | :--- | :--- |
| **Backend Implementation** | Implemented | Routes are fully mounted and implemented in backend controller layers. |
| **OpenAPI Documentation** | Documented | All 10 APIs defined in `openapi.yaml` with explicit user story references. |
| **User-Story Mapping** | Implemented | Mapped to Milestone 1 stories in `m4_api_user_story_mapping.md`. |
| **Frontend Integration** | Integrated | Frontend views consume the real endpoints. |
| **Postman Documentation** | Integrated | Grouped under `"Milestone 4 — True New APIs"` in `CivicSaathi.postman_collection.json`. |
| **API Documentation** | Documented | Structured scope and coverage documented here. |
| **UAT Plan** | Documented | UAT template updated in `user_testing_plan.md` to reference correct stories/epics. |
| **Test Implementation Status** | Implemented | Pytest cases for the 10 APIs are fully written in `backend/tests/`. |
| **Test Execution Status** | Pending | Not executed during this task. |
| **Environment Limitations** | Documented | Dependencies on Postgres DB/Gemini API noted. |
