# End-to-End Role-Based Workflows Report

## 1. Citizen Workflow
- **Register:** `POST /users/register` -> Citizen account created (`201 Created`).
- **Login:** `POST /auth/login` -> Receives `TokenPairData`, stores tokens in `localStorage`.
- **Dashboard:** `GET /complaints/dashboard-summary` -> Displays total, resolved, and pending complaint stats.
- **Submit Complaint:** `POST /complaints` -> Sends `ComplaintCreateRequest` with title, category, ward, lat/lng coordinates.
- **Upload Media:** `POST /media` -> Sends `multipart/form-data` attachments.
- **View & Track Complaint:** `GET /complaints/my` & `GET /complaints/{id}/history` -> Renders timeline events.
- **Reopen Complaint:** `POST /complaints/{id}/reopen` -> Reopens closed/resolved complaint (`201 Created`).

## 2. Department Officer Workflow
- **Login:** `POST /auth/login` -> Receives `AuthUser` with role `DEPARTMENT_OFFICER`.
- **Complaint Queue:** `GET /complaints` -> Filters queue by status and department.
- **Review & Confirm Complaint:** `POST /complaints/{id}/confirm` -> Confirms complaint and attaches officer remarks.
- **Assign Complaint:** `POST /complaints/{id}/assignments` -> Creates assignment record for execution provider or department.
- **Create Work Order:** `POST /assignments/{id}/work-orders` -> Spawns work order with completion deadline and instructions.
- **Verify Work Order:** `POST /work-orders/{id}/verify` -> Formally verifies completed work order.
- **Return Work Order:** `POST /work-orders/{id}/return` -> Returns work order to provider with rework remarks.

## 3. Government Analyst Workflow
- **Login:** `POST /auth/login` -> Receives `AuthUser` with role `GOVERNMENT_ANALYST`.
- **Analytics & KPI Dashboard:** `GET /dashboards/kpi` -> Renders city-wide resolution rate %, avg resolution hours, and ward-wise counts.
- **Department Management:** `GET /departments`, `POST /departments`, `PATCH /departments/{id}` -> Full department CRUD.
- **Reports & Schedules:** `POST /reports`, `GET /reports/{id}/export`, `GET/POST /report-schedules` -> Exports binary PDF/CSV reports.
- **SLA Policies & Escalations:** `GET /sla-policies/kpi-summary`, `POST /sla-policies` -> Configures warning and resolution SLA thresholds.

## 4. Execution Provider Workflow
- **Login:** `POST /auth/login` -> Receives `AuthUser` with role `EXECUTION_PROVIDER`.
- **Assigned Work Orders:** `GET /work-orders?executionProviderId=X` -> Lists assigned work orders.
- **Upload Completion Proof:** `POST /work-orders/{id}/completion-proof` -> Uploads `after_file` image proof via `multipart/form-data`.
