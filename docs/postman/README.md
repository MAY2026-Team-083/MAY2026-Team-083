# CivicSaathi Postman API Testing Guide

This directory contains the official production **Postman Collection** and **Postman Environment** for CivicSaathi. The collection covers 100% of all 81 mounted FastAPI backend endpoints (`/api/v1/...` and `/health`).

---

## Assets Included

| File | Description |
|---|---|
| [`CivicSaathi.postman_collection.json`](./CivicSaathi.postman_collection.json) | Complete Postman Collection (v2.1 JSON) containing 81 requests grouped into 13 workflow folders. |
| [`CivicSaathi.postman_environment.json`](./CivicSaathi.postman_environment.json) | Postman Environment JSON pre-configured with `baseUrl` and dynamically populated token/ID variables. |

---

## Purpose

The CivicSaathi Postman collection enables automated end-to-end API testing, endpoint inspection, role-based workflow validation, and load execution against the FastAPI backend.

Key Features:
- **100% Endpoint Coverage:** Includes all 81 production FastAPI routes.
- **Dynamic Token & ID Propagation:** Test scripts automatically extract JWT tokens (`accessToken`, `refreshToken`) and created resource IDs (`complaintId`, `assignmentId`, `workOrderId`, etc.) and store them directly into the environment.
- **Sequential Execution Ready:** Formatted for execution via Postman Collection Runner or Newman CLI.
- **Role-Based Authorization:** Protected endpoints automatically inherit `Bearer {{accessToken}}` headers.

---

## Prerequisites

1. **Postman Desktop App** (v10+ recommended) or **Newman CLI** (`npm install -g newman`).
2. **CivicSaathi FastAPI Backend** running locally or in Docker:
   ```bash
   # Launch backend server (default: http://localhost:8000)
   cd backend
   uvicorn app.main:app --reload --port 8000
   ```

---

## Environment Setup & Import Instructions

### Step 1: Import into Postman
1. Open Postman.
2. Click **Import** (top left).
3. Drag & drop both files from `docs/postman/`:
   - `CivicSaathi.postman_collection.json`
   - `CivicSaathi.postman_environment.json`
4. Confirm import.

### Step 2: Activate Environment
1. In the top-right corner environment dropdown, select **"CivicSaathi Environment"**.
2. Verify that `baseUrl` is set to `http://localhost:8000/api/v1`.

> [!IMPORTANT]
> **Manual Input Requirement:** Only `baseUrl` needs to be set manually if your backend runs on a non-default host/port. **All other variables (access tokens, refresh tokens, and entity IDs) are automatically populated** by Postman test scripts during request execution.

---

## Environment Variables Reference

| Variable | Purpose | Populated By / Default |
|---|---|---|
| `baseUrl` | Backend API base URL | **Manually configured** (`http://localhost:8000/api/v1`) |
| `accessToken` | JWT Access Token for Bearer auth | Automatically set by `POST /auth/login` |
| `refreshToken` | JWT Refresh Token for session renewal | Automatically set by `POST /auth/login` |
| `citizenId` | Created or target Citizen User ID | Automatically set by `POST /users/register` (Default: `1`) |
| `officerId` | Target Department Officer User ID | Used for department & assignment flows (Default: `2`) |
| `analystId` | Target Government Analyst User ID | Used for administrative & report flows (Default: `3`) |
| `departmentId` | Created Department ID | Automatically set by `POST /departments` (Default: `1`) |
| `complaintId` | Created Complaint ID | Automatically set by `POST /complaints` (Default: `1`) |
| `assignmentId` | Created Assignment ID | Automatically set by `POST /complaints/{id}/assignments` (Default: `1`) |
| `workOrderId` | Created Work Order ID | Automatically set by `POST /assignments/{id}/work-orders` (Default: `1`) |
| `batchId` | Created Work Order Batch ID | Automatically set by `POST /work-order-batches` (Default: `1`) |
| `notificationId` | Target Notification ID | Used for notification read operations (Default: `1`) |
| `reportId` | Generated Report ID | Automatically set by `POST /reports` (Default: `1`) |
| `scheduleId` | Created Report Schedule ID | Automatically set by `POST /report-schedules` (Default: `1`) |
| `slaPolicyId` | Created SLA Policy ID | Automatically set by `POST /sla-policies` (Default: `1`) |
| `mediaId` | Uploaded Media ID | Automatically set by `POST /complaints/{id}/media` (Default: `1`) |

---

## Collection Folder Structure & Recommended Execution Order

To run an end-to-end integration test flow using the **Postman Collection Runner**, execute folders in this exact order:

```text
1. Health                             → Validates backend server liveness (/health)
2. Authentication                     → Obtains accessToken and refreshToken via POST /auth/login
3. Users                              → Registers citizen users and manages profile details
4. Departments                        → Configures municipal departments and officer rosters
5. Categories                         → Queries and creates grievance categories
6. Complaints                         → Submits citizen complaints, views history, and manages status
7. Assignments                        → Assigns complaints to department officers
8. Work Orders                        → Spawns work orders, uploads proof, verifies & returns orders
9. Notifications                      → Fetches unread counts and marks notifications as read
10. Reports                           → Generates reports, exports binary files & manages schedules
11. SLA Policies                      → Configures resolution thresholds & monitors overdue complaints
12. Locations                         → Reverse-geocodes coordinates and validates ward boundaries
13. Media                             → Uploads evidence files (multipart) and manages attachments
```

---

## Authentication & Automatic Token Flow

### How Login Auto-Populates Tokens
When you send `POST /api/v1/auth/login`, the embedded test script automatically extracts `accessToken` and `refreshToken` from the response JSON and saves them to the active environment:

```javascript
const res = pm.response.json();
if (res && res.data) {
    if (res.data.accessToken) pm.environment.set("accessToken", res.data.accessToken);
    if (res.data.refreshToken) pm.environment.set("refreshToken", res.data.refreshToken);
}
```

### Inherited Bearer Token Authorization
All protected requests in the collection inherit authorization from the collection hierarchy or request settings:
- **Authorization Header:** `Bearer {{accessToken}}`
- Public endpoints (`/auth/login`, `/users/register`, `/auth/password/forgot`, `/auth/password/reset`, `/health`) are explicitly set to **No Auth**.

---

## How to Reset Environment State

If you want to clear previous execution tokens and IDs:
1. Open **Environments** in Postman.
2. Select **CivicSaathi Environment**.
3. Clear values for `accessToken`, `refreshToken`, `complaintId`, `workOrderId`, etc. (leave `baseUrl` intact).
4. Save environment changes.
5. Re-run `POST /auth/login` to obtain fresh tokens.

---

## Command Line Execution via Newman

You can execute the entire collection automatically in CI/CD pipelines using Newman:

```bash
newman run docs/postman/CivicSaathi.postman_collection.json \
  -e docs/postman/CivicSaathi.postman_environment.json \
  --reporters cli,junit
```

---

## Troubleshooting Common Errors

| Error / Status | Probable Cause | Resolution |
|---|---|---|
| **Connection Refused (`ECONNREFUSED`)** | FastAPI backend server is not running or running on a different port. | Ensure Uvicorn is running (`uvicorn app.main:app --port 8000`). Check `baseUrl` variable. |
| **401 Unauthorized** | Missing or expired `accessToken`. | Re-run `POST /auth/login` in the **Authentication** folder to refresh `{{accessToken}}`. |
| **403 Forbidden** | The authenticated user role (e.g. `CITIZEN`) lacks permission for an administrative endpoint (e.g. `POST /departments`). | Log in as a `GOVERNMENT_ANALYST` or `DEPARTMENT_OFFICER` user. |
| **404 Not Found** | The entity ID referenced in path (e.g. `{{complaintId}}`) does not exist in the database. | Execute creation endpoints (`POST /complaints`, `POST /departments`, etc.) first to populate valid IDs. |
| **422 Unprocessable Entity** | Missing or invalid request body fields. | Check request JSON payload against Pydantic schema requirements. |
| **CORS Errors (In-Browser)** | Backend origin mismatch. | Ensure backend `CORS_ORIGINS` includes your client origin (or use Postman Desktop App which bypasses CORS). |
