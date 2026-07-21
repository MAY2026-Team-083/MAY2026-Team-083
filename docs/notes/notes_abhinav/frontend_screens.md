# CivicSaathi — Frontend Screen Map

> Last updated: 2026-07-20
> Design system reference: `frontend/stitch_civicsaathi_grievance_redressal_platform/stitch_civicsaathi_grievance_redressal_platform/civic_intelligence_system/DESIGN.md`
> API reference: `docs/Project_docs_offical/05_List_of_APIs_with_Interface/`

**Legend:**
- ✅ Built (has `code.html` + `screen.png`)
- 🔴 Pending
- 🟢 Citizen · 🔵 Dept Officer · 🟠 Exec Provider · 🟣 Analyst
- Modals/panels that live **inside** an existing screen are noted inline — they are NOT separate screen files.

---

## ✅ Already Built (11 screens)

| Folder | Description | Role |
|---|---|---|
| `login_civicsaathi` | Login — email + password | All |
| `register_civicsaathi` | Citizen self-registration | 🟢 |
| `citizen_dashboard_civicsaathi` | Citizen home: complaint list + status summary | 🟢 |
| `submit_complaint_civicsaathi` | Multi-step complaint submission (location + media inline) | 🟢 |
| `officer_dashboard_civicsaathi` | Officer home: incoming complaint queue | 🔵 |
| `review_complaint_civicsaathi` | Complaint detail + assignment panel for officer | 🔵 |
| `work_order_details_civicsaathi` | Work order detail view | 🔵 🟠 |
| `execution_provider_dashboard_civicsaathi` | Exec Provider home: assigned work order list | 🟠 |
| `analytics_dashboard_civicsaathi` | Live KPI dashboard with charts | 🟣 |
| `reports_escalations_civicsaathi` | Reports list + escalation alerts | 🟣 |
| `civic_intelligence_system` | Design system doc only (DESIGN.md) — **code.html still needed** | — |

---

## 🔴 Pending Screens (22)

---

### Group 1 — Authentication & Password Flow
> API file: `01-authentication-authorization-apis.md`

| # | Folder Name | Description | Role | API Endpoints | Status |
|---|---|---|---|---|---|
| 1 | `forgot_password_civicsaathi` | Enter email → trigger reset email | All | `POST /auth/password/forgot` | 🔴 |
| 2 | `reset_password_civicsaathi` | New-password form, opened from email link (token in URL) | All | `POST /auth/password/reset` | 🔴 |

**Modals/components that live inside existing screens (not separate files):**
- Session expired → redirect to login (handled by JS auth guard, not a screen)

---

### Group 2 — User Profile
> API file: `02-user-management-apis.md`

| # | Folder Name | Description | Role | API Endpoints | Status |
|---|---|---|---|---|---|
| 3 | `user_profile_civicsaathi` | View/edit name, phone, address/ward, designation; change password in-page | All (role-aware fields) | `GET /users/me`, `PATCH /users/{id}`, `PATCH /users/{id}/password` | 🔴 |

**Modals/components inside this screen:**
- Change password → inline form section (not a separate screen)

---

### Group 3 — Complaint Detail & Tracking (Citizen)
> API file: `03-complaint-management-apis.md`

| # | Folder Name | Description | Role | API Endpoints | Status |
|---|---|---|---|---|---|
| 4 | `complaint_detail_citizen_civicsaathi` | Full complaint view: description, location, media, status badge, assignment info, status history timeline (tabs inside this page) | 🟢 | `GET /complaints/{id}`, `GET /complaints/{id}/history`, `GET /complaints/{id}/assignments` | 🔴 |
| 5 | `track_complaint_civicsaathi` | Public docket-number lookup — works without login | Public/🟢 | `GET /complaints/{id}` | 🔴 |

**Modals/components inside `complaint_detail_citizen_civicsaathi`:**
- Edit complaint → modal (only when `status = SUBMITTED`) → `PATCH /complaints/{id}`
- Status history → tab panel → `GET /complaints/{id}/history`

---

### Group 4 — Officer: Complaint List & Assignment
> API files: `03-complaint-management-apis.md`, `06-complaint-assignment-apis.md`

| # | Folder Name | Description | Role | API Endpoints | Status |
|---|---|---|---|---|---|
| 6 | `complaint_list_officer_civicsaathi` | Paginated, filterable list of all complaints (status, category, ward, date range) | 🔵 | `GET /complaints` | 🔴 |

**Modals/components inside `review_complaint_civicsaathi` (already built):**
- Assign dept panel → `POST /complaints/{id}/assignments`, `GET /departments`
- Reassign / update priority → modal → `PATCH /assignments/{id}`
- View assignment history → inline section

---

### Group 5 — Officer: Work Order Operations
> API files: `08-work-order-management-apis.md`, `09-verification-closure-apis.md`

| # | Folder Name | Description | Role | API Endpoints | Status |
|---|---|---|---|---|---|
| 7 | `create_work_order_civicsaathi` | Form: select execution provider, scheduled date, deadline, instructions | 🔵 | `POST /assignments/{id}/work-orders` | 🔴 |
| 8 | `work_order_list_officer_civicsaathi` | Searchable list of work orders; overdue filter; workload view per provider | 🔵 | `GET /work-orders`, `GET /work-orders?overdue=true` | 🔴 |
| 9 | `verification_review_civicsaathi` | Officer reviews completion proof (before/after images), approves or returns for correction | 🔵 | `GET /work-orders/{id}/verification`, `POST /work-orders/{id}/verify`, `POST /work-orders/{id}/return`, `POST /complaints/{id}/close` | 🔴 |
| 10 | `work_order_batch_civicsaathi` | Create batch of nearby work orders for one field visit; add/remove orders from batch | 🔵 | `POST /work-order-batches`, `GET /work-order-batches/{id}`, `PUT /work-order-batches/{id}/work-orders/{id}`, `DELETE /work-order-batches/{id}/work-orders/{id}` | 🔴 |

**Modals/components inside these screens:**
- Complaint closure confirmation → confirm dialog inside `verification_review_civicsaathi` → `POST /complaints/{id}/close`

---

### Group 6 — Execution Provider Operations
> API files: `08-work-order-management-apis.md`, `09-verification-closure-apis.md`

| # | Folder Name | Description | Role | API Endpoints | Status |
|---|---|---|---|---|---|
| 11 | `work_order_detail_exec_civicsaathi` | Full work order: complaint info, location, instructions, deadline, progress update button, verification outcome section | 🟠 | `GET /work-orders/{id}`, `PATCH /work-orders/{id}`, `GET /work-orders/{id}/verification` | 🔴 |
| 12 | `upload_completion_proof_civicsaathi` | Upload before/after photos + remarks; marks work COMPLETED | 🟠 | `POST /work-orders/{id}/completion-proof` | 🔴 |

**Modals/components inside `work_order_detail_exec_civicsaathi`:**
- Status update → inline button/dropdown → `PATCH /work-orders/{id}` (`SCHEDULED` / `IN_PROGRESS`)
- Verification outcome → read-only section → `GET /work-orders/{id}/verification`

---

### Group 7 — Department Management (Analyst Admin)
> API file: `07-department-management-apis.md`

| # | Folder Name | Description | Role | API Endpoints | Status |
|---|---|---|---|---|---|
| 13 | `department_list_civicsaathi` | List all departments with search | 🟣 (🔵 read-only) | `GET /departments` | 🔴 |
| 14 | `department_detail_civicsaathi` | Department info + officer roster with deactivate action | 🟣 🔵 | `GET /departments/{id}`, `GET /departments/{id}/officers`, `DELETE /departments/{id}/officers/{id}` | 🔴 |
| 15 | `create_edit_department_civicsaathi` | Create new or edit existing department (one form page) | 🟣 | `POST /departments`, `PATCH /departments/{id}` | 🔴 |

**Modals/components inside `department_detail_civicsaathi`:**
- Add officer → side panel/modal → `POST /departments/{id}/officers`
- Deactivate officer → confirm dialog → `DELETE /departments/{id}/officers/{id}`

---

### Group 8 — Reporting & Analytics
> API file: `11-reporting-analytics-apis.md`

| # | Folder Name | Description | Role | API Endpoints | Status |
|---|---|---|---|---|---|
| 16 | `generate_report_civicsaathi` | Generate report on demand (type, period, format) + list of past reports with download links | 🟣 🔵 | `POST /reports`, `GET /reports`, `GET /reports/{id}/export` | 🔴 |
| 17 | `report_schedules_civicsaathi` | Create/view/pause/delete recurring weekly or monthly report schedules | 🟣 | `POST /report-schedules`, `GET /report-schedules`, `PATCH /report-schedules/{id}`, `DELETE /report-schedules/{id}` | 🔴 |

> `analytics_dashboard_civicsaathi` (already built) covers `GET /dashboards/kpi` for the analyst.
> Officer's dept-scoped KPI view is a **tab inside `officer_dashboard_civicsaathi`**, not a new screen.

---

### Group 9 — Escalation & SLA Policy
> API file: `12-escalation-policy-management-apis.md`

| # | Folder Name | Description | Role | API Endpoints | Status |
|---|---|---|---|---|---|
| 18 | `sla_policy_civicsaathi` | List SLA policies per category + create/edit via modal | 🟣 (🔵 read-only) | `GET /sla-policies`, `POST /sla-policies`, `PATCH /sla-policies/{id}` | 🔴 |
| 19 | `overdue_chronic_issues_civicsaathi` | Two-tab screen: (1) overdue complaints per policy, (2) chronic/recurring clusters | 🟣 🔵 | `GET /sla-policies/{id}/overdue-complaints`, `GET /sla-policies/{id}/chronic-complaints` | 🔴 |

---

### Group 10 — Shared / Utility Screens

| # | Folder Name | Description | Role | API Endpoints | Status |
|---|---|---|---|---|---|
| 20 | `landing_page_civicsaathi` | Public home before login: project info, login + register CTAs | Public | — | 🔴 |
| 21 | `first_login_change_password_civicsaathi` | Forced password-change gate for officers on first login | 🔵 | `PATCH /users/{id}/password` | 🔴 |
| 22 | `error_pages_civicsaathi` | 404 + 403 error screens (one template, two states) | All | — | 🔴 |

---

## Total Count

| | Count |
|---|---|
| ✅ Already built | 11 |
| 🔴 Pending screens | **22** |
| **Total screens** | **33** |

---

## Notes on Things That Are NOT Separate Screens

The following were considered but are **modals, panels, or in-page sections** — they live inside an existing screen:

| What | Lives inside |
|---|---|
| Edit complaint form | `complaint_detail_citizen_civicsaathi` |
| Status history timeline | `complaint_detail_citizen_civicsaathi` |
| Assign dept panel | `review_complaint_civicsaathi` (already built) |
| Reassign / reprioritize modal | `review_complaint_civicsaathi` |
| Work order progress update | `work_order_detail_exec_civicsaathi` |
| Verification outcome (read-only) | `work_order_detail_exec_civicsaathi` |
| Complaint closure confirm dialog | `verification_review_civicsaathi` |
| Add officer modal | `department_detail_civicsaathi` |
| Change password section | `user_profile_civicsaathi` |
| Notification bell/panel | Nav bar component (all dashboards) |
| Officer KPI tab | `officer_dashboard_civicsaathi` |
