# Endpoint Mapping & Integration Status (Modules 1–10 Verified)

This document maps every Authentication, Users / Profile, Complaints, Assignments, Work Orders, Notifications, Departments, Reports / Analytics, SLA Policies / Escalations, and Categories, Locations & Media API request against the FastAPI backend specification.

---

## Module 1: Authentication Mapping Matrix

| Frontend Module | Frontend API Function | Frontend URL & Method | Backend Router & Endpoint | Status | Classification | Mismatch / Alignment Summary |
|---|---|---|---|---|---|---|
| **Auth** | `authApi.login` | `POST /auth/login` | `auth.py:19`: `POST /api/v1/auth/login` | ✅ PASS | None | 100% compliant (`LoginRequest` -> `Envelope[TokenPairData]`). |
| **Auth** | `authApi.logout` | `POST /auth/logout` | `auth.py:25`: `POST /api/v1/auth/logout` | ✅ PASS | None | 100% compliant (HTTP 204 No Content). |
| **Auth** | `authApi.refreshToken` | `POST /auth/token/refresh` | `auth.py:30`: `POST /api/v1/auth/token/refresh` | ✅ PASS | None | 100% compliant (`RefreshRequest` -> `Envelope[TokenPairData]`). |
| **Auth** | `authApi.me` | `GET /auth/me` | `auth.py:36`: `GET /api/v1/auth/me` | ✅ PASS | None | 100% compliant (`Envelope[AuthUser]`). |
| **Auth** | `authApi.forgotPassword` | `POST /auth/password/forgot` | `auth.py:42`: `POST /api/v1/auth/password/forgot` | ✅ PASS | None | 100% compliant (`ForgotPasswordRequest` -> HTTP 202). |
| **Auth** | `authApi.resetPassword` | `POST /auth/password/reset` | `auth.py:47`: `POST /api/v1/auth/password/reset` | ✅ PASS | None | 100% compliant (`ResetPasswordRequest` -> HTTP 204). |
| **Auth** | `UserService.register_citizen` | `POST /users/register` | `users.py:18`: `POST /api/v1/users/register` | ✅ PASS | None | 100% compliant (`RegisterRequest` -> `Envelope[RegisterResponseData]`). |

---

## Module 2: Users / Profile Mapping Matrix

| Frontend Module | Frontend API Function | Frontend URL & Method | Backend Router & Endpoint | Status | Classification | Mismatch / Alignment Summary |
|---|---|---|---|---|---|---|
| **Profile** | `getProfile` | `GET /users/me` | `users.py:24`: `GET /api/v1/users/me` | ✅ PASS | None | 100% compliant (Unwraps `Envelope[UserProfile]`). |
| **Profile** | `updateProfile` | `PATCH /users/{user_id}` | `users.py:38`: `PATCH /api/v1/users/{user_id}` | ✅ PASS | None | 100% compliant (`UserUpdateRequest` -> `Envelope[UserProfile]`). |
| **Profile** | `changePassword` | `PATCH /users/{user_id}/password` | `users.py:49`: `PATCH /api/v1/users/{user_id}/password` | ✅ PASS | None | 100% compliant (`ChangePasswordRequest` -> HTTP 204). |

---

## Module 3: Complaints Mapping Matrix

| Frontend Module | Frontend API Function | Frontend URL & Method | Backend Router & Endpoint | Status | Classification | Mismatch / Alignment Summary |
|---|---|---|---|---|---|---|
| **Complaints** | `complaintsApi.list` | `GET /complaints` | `complaints.py:42`: `GET /api/v1/complaints` | ✅ PASS | None | Unwraps `ListEnvelope[ComplaintResponse]`. |
| **Complaints** | `complaintsApi.listMy` | `GET /complaints/my` | `complaints.py:69`: `GET /api/v1/complaints/my` | ✅ PASS | None | Unwraps `ListEnvelope[ComplaintResponse]`. |
| **Complaints** | `getComplaintById` | `GET /complaints/{id}` | `complaints.py:94`: `GET /api/v1/complaints/{id}` | ✅ PASS | None | Unwraps `Envelope[ComplaintResponse]`. |
| **Complaints** | `createComplaint` | `POST /complaints` | `complaints.py:27`: `POST /api/v1/complaints` | ✅ PASS | None | `ComplaintCreateRequest` -> `Envelope[ComplaintResponse]`. |
| **Complaints** | `updateComplaint` | `PATCH /complaints/{id}` | `complaints.py:113`: `PATCH /api/v1/complaints/{id}` | ✅ PASS | None | `ComplaintUpdateRequest` -> `Envelope[ComplaintResponse]`. |
| **Complaints** | `getComplaintHistory` | `GET /complaints/{id}/history` | `complaints.py:124`: `GET /api/v1/complaints/{id}/history` | ✅ PASS | None | Unwraps `Envelope[list[ComplaintStatusHistoryItem]]`. |
| **Complaints** | `confirmComplaint` | `POST /complaints/{id}/confirm` | `complaints.py:132`: `POST /api/v1/complaints/{id}/confirm` | ✅ PASS | None | `ComplaintConfirmRequest` -> `Envelope[ComplaintResponse]`. |
| **Complaints** | `reopenComplaint` | `POST /complaints/{id}/reopen` | `complaints.py:149`: `POST /api/v1/complaints/{id}/reopen` | ✅ PASS | None | `ComplaintReopenRequest` -> `Envelope[ComplaintResponse]`. |
| **Complaints** | `closeComplaint` | `POST /complaints/{id}/close` | `complaints.py:160`: `POST /api/v1/complaints/{id}/close` | ✅ PASS | None | Unwraps `Envelope[CloseComplaintResponseData]`. |

---

## Module 4: Assignments Mapping Matrix

| Frontend Module | Frontend API Function | Frontend URL & Method | Backend Router & Endpoint | Status | Classification | Mismatch / Alignment Summary |
|---|---|---|---|---|---|---|
| **Assignments** | `assignmentsApi.getAssignmentsForComplaint` | `GET /complaints/{id}/assignments` | `assignments.py:29`: `GET /api/v1/complaints/{id}/assignments` | ✅ PASS | None | Unwraps `Envelope[list[AssignmentResponse]]`. |
| **Assignments** | `assignmentsApi.createAssignment` | `POST /complaints/{id}/assignments` | `assignments.py:13`: `POST /api/v1/complaints/{id}/assignments` | ✅ PASS | None | `AssignmentCreateRequest` -> `Envelope[AssignmentResponse]`. |
| **Assignments** | `assignmentsApi.updateAssignment` | `PATCH /assignments/{id}` | `assignments.py:38`: `PATCH /api/v1/assignments/{assignment_id}` | ✅ PASS | None | `AssignmentUpdateRequest` -> `Envelope[AssignmentResponse]`. |
| **Assignments** | `assignmentsApi.deleteAssignment` | `DELETE /assignments/{id}` | `assignments.py:52`: `DELETE /api/v1/assignments/{assignment_id}` | ✅ PASS | None | HTTP 204 No Content. |

---

## Module 5: Work Orders Mapping Matrix

| Frontend Module | Frontend API Function | Frontend URL & Method | Backend Router & Endpoint | Status | Classification | Mismatch / Alignment Summary |
|---|---|---|---|---|---|---|
| **Work Orders** | `createWorkOrder` | `POST /assignments/{id}/work-orders` | `work_orders.py:16`: `POST /api/v1/assignments/{assignment_id}/work-orders` | ✅ PASS | None | `WorkOrderCreateRequest` -> `Envelope[WorkOrderResponse]`. |
| **Work Orders** | `getWorkOrders` | `GET /work-orders` | `work_orders.py:40`: `GET /api/v1/work-orders` | ✅ PASS | None | Unwraps `ListEnvelope[WorkOrderResponse]`. |
| **Work Orders** | `getWorkOrderById` | `GET /work-orders/{id}` | `work_orders.py:32`: `GET /api/v1/work-orders/{work_order_id}` | ✅ PASS | None | Unwraps `Envelope[WorkOrderResponse]`. |
| **Work Orders** | `uploadCompletionProof` | `POST /work-orders/{id}/completion-proof` | `work_orders.py:74`: `POST /api/v1/work-orders/{work_order_id}/completion-proof` | ✅ PASS | None | Multipart form-data (`after_file`, `remarks`). |
| **Work Orders** | `verifyWorkOrder` | `POST /work-orders/{id}/verify` | `work_orders.py:107`: `POST /api/v1/work-orders/{work_order_id}/verify` | ✅ PASS | None | Verified HTTP `POST` method (not `PATCH`). |
| **Work Orders** | `getVerification` | `GET /work-orders/{id}/verification` | `work_orders.py:99`: `GET /api/v1/work-orders/{work_order_id}/verification` | ✅ PASS | None | Unwraps `Envelope[VerificationResponse]`. |
| **Work Orders** | `returnWorkOrder` | `POST /work-orders/{id}/return` | `work_orders.py:122`: `POST /api/v1/work-orders/{work_order_id}/return` | ✅ PASS | None | `ReturnWorkOrderRequest` -> `Envelope[VerificationResponse]`. |

---

## Module 6: Notifications Mapping Matrix

| Frontend Module | Frontend API Function | Frontend URL & Method | Backend Router & Endpoint | Status | Classification | Mismatch / Alignment Summary |
|---|---|---|---|---|---|---|
| **Notifications** | `getNotifications` / `list` | `GET /notifications` | `notifications.py:16`: `GET /api/v1/notifications` | ✅ PASS | None | Unwraps `ListEnvelope[NotificationResponse]`. |
| **Notifications** | `getUnreadCount` | `GET /notifications/unread-count` | `notifications.py:60`: `GET /api/v1/notifications/unread-count` | ✅ PASS | None | Unwraps `Envelope[UnreadCountResponse]`. |
| **Notifications** | `markAsRead` / `markRead` | `PATCH /notifications/{id}/read` | `notifications.py:38`: `PATCH /api/v1/notifications/{id}/read` | ✅ PASS | None | Verified HTTP `PATCH` method (not `POST`). |
| **Notifications** | `markAllAsRead` / `markAllRead` | `POST /notifications/mark-all-read` | `notifications.py:68`: `POST /api/v1/notifications/mark-all-read` | ✅ PASS | None | Verified HTTP `POST` method (not `PATCH`). |
| **Notifications** | `notificationsApi.summary` | `GET /notifications/summary` | `notifications.py:52`: `GET /api/v1/notifications/summary` | ✅ PASS | None | Unwraps `Envelope[NotificationSummaryResponse]`. |

---

## Module 7: Departments Mapping Matrix

| Frontend Module | Frontend API Function | Frontend URL & Method | Backend Router & Endpoint | Status | Classification | Mismatch / Alignment Summary |
|---|---|---|---|---|---|---|
| **Departments** | `departmentsApi.list` | `GET /departments` | `departments.py:52`: `GET /api/v1/departments` | ✅ PASS | None | Unwraps `ListEnvelope[DepartmentResponse]`. |
| **Departments** | `departmentsApi.options` | `GET /departments/options` | `departments.py:79`: `GET /api/v1/departments/options` | ✅ PASS | None | Used for lightweight dropdowns (`Envelope[list[DepartmentOption]]`). |
| **Departments** | `departmentsApi.getById` | `GET /departments/{id}` | `departments.py:42`: `GET /api/v1/departments/{department_id}` | ✅ PASS | None | Unwraps `Envelope[DepartmentResponse]`. |
| **Departments** | `departmentsApi.create` | `POST /departments` | `departments.py:22`: `POST /api/v1/departments` | ✅ PASS | None | `DepartmentCreateRequest` -> `Envelope[DepartmentResponse]`. |
| **Departments** | `departmentsApi.update` | `PATCH /departments/{id}` | `departments.py:87`: `PATCH /api/v1/departments/{department_id}` | ✅ PASS | None | `DepartmentUpdateRequest` -> `Envelope[DepartmentResponse]`. |
| **Departments** | `departmentsApi.getOfficers` | `GET /departments/{id}/officers` | `departments.py:116`: `GET /api/v1/departments/{department_id}/officers` | ✅ PASS | None | Unwraps `Envelope[list[DepartmentOfficerItem]]`. |
| **Departments** | `departmentsApi.removeOfficer` | `DELETE /departments/{deptId}/officers/{officerId}` | `departments.py:124`: `DELETE /api/v1/departments/{dept_id}/officers/{officer_id}` | ✅ PASS | None | HTTP 204 No Content. |

---

## Module 8: Reports & Analytics Mapping Matrix

| Frontend Module | Frontend API Function | Frontend URL & Method | Backend Router & Endpoint | Status | Classification | Mismatch / Alignment Summary |
|---|---|---|---|---|---|---|
| **Reports** | `reportsApi.kpiSummary` | `GET /dashboards/kpi` | `reports.py:109`: `GET /api/v1/dashboards/kpi` | ✅ PASS | None | Unwraps `Envelope[KpiDashboardResponse]`. |
| **Reports** | `reportsApi.generateReport` | `POST /reports` | `reports.py:23`: `POST /api/v1/reports` | ✅ PASS | None | `ReportGenerateRequest` -> `Envelope[ReportResponse]`. |
| **Reports** | `reportsApi.reportHistory` | `GET /reports` | `reports.py:44`: `GET /api/v1/reports` | ✅ PASS | None | Unwraps `ListEnvelope[ReportResponse]`. |
| **Reports** | `reportsApi.exportReport` | `GET /reports/{id}/export` | `reports.py:59`: `GET /api/v1/reports/{report_id}/export` | ✅ PASS | None | Binary Blob export response. |
| **Reports** | `reportsApi.listSchedules` | `GET /report-schedules` | `reports.py:94`: `GET /api/v1/report-schedules` | ✅ PASS | None | Unwraps `Envelope[list[ReportScheduleResponse]]`. |
| **Reports** | `reportsApi.createSchedule` | `POST /report-schedules` | `reports.py:81`: `POST /api/v1/report-schedules` | ✅ PASS | None | `ReportScheduleCreateRequest` -> `Envelope[ReportScheduleResponse]`. |
| **Reports** | `reportsApi.updateSchedule` | `PATCH /report-schedules/{id}` | `reports.py:101`: `PATCH /api/v1/report-schedules/{schedule_id}` | ✅ PASS | None | `ReportScheduleUpdateRequest` -> `Envelope[ReportScheduleResponse]`. |
| **Reports** | `reportsApi.deleteSchedule` | `DELETE /report-schedules/{id}` | `reports.py:116`: `DELETE /api/v1/report-schedules/{schedule_id}` | ✅ PASS | None | HTTP 204 No Content. |

---

## Module 9: SLA Policies / Escalations Mapping Matrix

| Frontend Module | Frontend API Function | Frontend URL & Method | Backend Router & Endpoint | Status | Classification | Mismatch / Alignment Summary |
|---|---|---|---|---|---|---|
| **Escalations** | `escalationsApi.kpiSummary` | `GET /sla-policies/kpi-summary` | `escalations.py:78`: `GET /api/v1/sla-policies/kpi-summary` | ✅ PASS | None | Unwraps `Envelope[EscalationKpiSummaryResponse]`. |
| **Escalations** | `escalationsApi.getSlaPolicies` | `GET /sla-policies` | `escalations.py:35`: `GET /api/v1/sla-policies` | ✅ PASS | None | Unwraps `ListEnvelope[SLAPolicyResponse]`. |
| **Escalations** | `escalationsApi.createSlaPolicy` | `POST /sla-policies` | `escalations.py:22`: `POST /api/v1/sla-policies` | ✅ PASS | None | `SLAPolicyCreateRequest` -> `Envelope[SLAPolicyResponse]`. |
| **Escalations** | `escalationsApi.updateSlaPolicy` | `PATCH /sla-policies/{id}` | `escalations.py:52`: `PATCH /api/v1/sla-policies/{policy_id}` | ✅ PASS | None | `SLAPolicyUpdateRequest` -> `Envelope[SLAPolicyResponse]`. |
| **Escalations** | `escalationsApi.getOverdueComplaints` | `GET /sla-policies/{id}/overdue-complaints` | `escalations.py:67`: `GET /api/v1/sla-policies/{policy_id}/overdue-complaints` | ✅ PASS | None | Unwraps `Envelope[list[ComplaintResponse]]`. |
| **Escalations** | `escalationsApi.getChronicComplaints` | `GET /sla-policies/{id}/chronic-complaints` | `escalations.py:73`: `GET /api/v1/sla-policies/{policy_id}/chronic-complaints` | ✅ PASS | None | Unwraps `Envelope[list[ComplaintResponse]]`. |

---

## Module 10: Categories, Locations & Media Mapping Matrix

| Frontend Module | Frontend API Function | Frontend URL & Method | Backend Router & Endpoint | Status | Classification | Mismatch / Alignment Summary |
|---|---|---|---|---|---|---|
| **Categories** | `getCategories` | `GET /categories` | `categories.py:16`: `GET /api/v1/categories` | ✅ PASS | None | Unwraps `Envelope[list[CategoryResponse]]`. |
| **Locations** | `locationsApi.getComplaintLocation` | `GET /complaints/{id}/location` | `locations.py:16`: `GET /api/v1/complaints/{complaint_id}/location` | ✅ PASS | None | Unwraps `Envelope[LocationResponse]`. |
| **Locations** | `locationsApi.updateComplaintLocation` | `PUT /complaints/{id}/location` | `locations.py:24`: `PUT /api/v1/complaints/{complaint_id}/location` | ✅ PASS | None | `LocationUpdateRequest` -> `Envelope[LocationResponse]`. |
| **Locations** | `locationsApi.reverseGeocode` | `POST /locations/reverse-geocode` | `locations.py:36`: `POST /api/v1/locations/reverse-geocode` | ✅ PASS | None | `ReverseGeocodeRequest` -> `Envelope[GeocodeResponse]`. |
| **Locations** | `locationsApi.validateLocation` | `POST /locations/validate` | `locations.py:44`: `POST /api/v1/locations/validate` | ✅ PASS | None | `LocationValidateRequest` -> `Envelope[LocationValidateResponse]`. |
| **Media** | `mediaApi.uploadMedia` | `POST /media` | `media.py:16`: `POST /api/v1/media` | ✅ PASS | None | Multipart form-data (`file`, `entity_type`, `entity_id`). |
| **Media** | `mediaApi.getMediaById` | `GET /media/{id}` | `media.py:39`: `GET /api/v1/media/{media_id}` | ✅ PASS | None | Unwraps `Envelope[MediaResponse]`. |
| **Media** | `mediaApi.deleteMedia` | `DELETE /media/{id}` | `media.py:47`: `DELETE /api/v1/media/{media_id}` | ✅ PASS | None | HTTP 204 No Content. |
