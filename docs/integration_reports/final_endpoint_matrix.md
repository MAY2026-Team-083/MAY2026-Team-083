# Final Endpoint Matrix — CivicSaathi Integration Audit

| Module | HTTP Method | Endpoint URL | Request DTO | Response DTO | Envelope Handling | Status |
|---|---|---|---|---|---|---|
| **Auth** | `POST` | `/api/v1/auth/login` | `LoginRequest` | `TokenPairData` | `Envelope<TokenPairData>` | ✅ PASS |
| **Auth** | `POST` | `/api/v1/auth/logout` | None | `void` | HTTP 204 No Content | ✅ PASS |
| **Auth** | `POST` | `/api/v1/auth/token/refresh` | `RefreshRequest` | `TokenPairData` | `Envelope<TokenPairData>` | ✅ PASS |
| **Auth** | `GET` | `/api/v1/auth/me` | None | `AuthUser` | `Envelope<AuthUser>` | ✅ PASS |
| **Auth** | `POST` | `/api/v1/auth/password/forgot` | `ForgotPasswordRequest` | `void` | HTTP 202 Accepted | ✅ PASS |
| **Auth** | `POST` | `/api/v1/auth/password/reset` | `ResetPasswordRequest` | `void` | HTTP 204 No Content | ✅ PASS |
| **Users** | `POST` | `/api/v1/users/register` | `RegisterRequest` | `RegisterResponseData` | `Envelope[RegisterResponseData]` | ✅ PASS |
| **Users** | `GET` | `/api/v1/users/me` | None | `UserProfile` | `Envelope[UserProfile]` | ✅ PASS |
| **Users** | `PATCH` | `/api/v1/users/{user_id}` | `UserUpdateRequest` | `UserProfile` | `Envelope[UserProfile]` | ✅ PASS |
| **Users** | `PATCH` | `/api/v1/users/{user_id}/password` | `ChangePasswordRequest` | `void` | HTTP 204 No Content | ✅ PASS |
| **Complaints** | `GET` | `/api/v1/complaints` | `ListComplaintsParams` | `ComplaintListItem[]` | `ListEnvelope[ComplaintResponse]` | ✅ PASS |
| **Complaints** | `GET` | `/api/v1/complaints/my` | `ListComplaintsParams` | `ComplaintListItem[]` | `ListEnvelope[ComplaintResponse]` | ✅ PASS |
| **Complaints** | `GET` | `/api/v1/complaints/{id}` | None | `ComplaintDetail` | `Envelope[ComplaintResponse]` | ✅ PASS |
| **Complaints** | `POST` | `/api/v1/complaints` | `ComplaintCreateRequest` | `ComplaintDetail` | `Envelope[ComplaintResponse]` | ✅ PASS |
| **Complaints** | `PATCH` | `/api/v1/complaints/{id}` | `ComplaintUpdateRequest` | `ComplaintDetail` | `Envelope[ComplaintResponse]` | ✅ PASS |
| **Complaints** | `GET` | `/api/v1/complaints/{id}/history` | None | `ComplaintTimelineEvent[]` | `Envelope[list[HistoryItem]]` | ✅ PASS |
| **Complaints** | `POST` | `/api/v1/complaints/{id}/confirm` | `ComplaintConfirmRequest` | `ComplaintDetail` | `Envelope[ComplaintResponse]` | ✅ PASS |
| **Complaints** | `POST` | `/api/v1/complaints/{id}/reopen` | `ComplaintReopenRequest` | `ComplaintDetail` | `Envelope[ComplaintResponse]` | ✅ PASS |
| **Complaints** | `POST` | `/api/v1/complaints/{id}/close` | None | `{ complaintId, status }` | `Envelope[CloseComplaintResponseData]` | ✅ PASS |
| **Complaints** | `GET` | `/api/v1/complaints/dashboard-summary` | None | `DashboardSummary` | `Envelope[DashboardSummaryData]` | ✅ PASS |
| **Complaints** | `GET` | `/api/v1/complaints/officer-dashboard-summary` | None | `OfficerSummary` | `Envelope[OfficerSummaryData]` | ✅ PASS |
| **Assignments** | `GET` | `/api/v1/complaints/{id}/assignments` | None | `Assignment[]` | `Envelope[list[AssignmentResponse]]` | ✅ PASS |
| **Assignments** | `POST` | `/api/v1/complaints/{id}/assignments` | `AssignmentCreateRequest` | `Assignment` | `Envelope[AssignmentResponse]` | ✅ PASS |
| **Assignments** | `PATCH` | `/api/v1/assignments/{id}` | `AssignmentUpdateRequest` | `Assignment` | `Envelope[AssignmentResponse]` | ✅ PASS |
| **Assignments** | `DELETE` | `/api/v1/assignments/{id}` | None | `void` | HTTP 204 No Content | ✅ PASS |
| **Work Orders** | `POST` | `/api/v1/assignments/{id}/work-orders` | `WorkOrderCreateRequest` | `WorkOrder` | `Envelope[WorkOrderResponse]` | ✅ PASS |
| **Work Orders** | `GET` | `/api/v1/work-orders` | `WorkOrderFilterParams` | `WorkOrderListItem[]` | `ListEnvelope[WorkOrderResponse]` | ✅ PASS |
| **Work Orders** | `GET` | `/api/v1/work-orders/{id}` | None | `WorkOrder` | `Envelope[WorkOrderResponse]` | ✅ PASS |
| **Work Orders** | `POST` | `/api/v1/work-orders/{id}/completion-proof` | Multipart (`after_file`, `remarks`) | `VerificationResponse` | `Envelope[VerificationResponse]` | ✅ PASS |
| **Work Orders** | `POST` | `/api/v1/work-orders/{id}/verify` | `VerifyRequest` | `VerificationResponse` | `Envelope[VerificationResponse]` | ✅ PASS |
| **Work Orders** | `GET` | `/api/v1/work-orders/{id}/verification` | None | `VerificationResponse` | `Envelope[VerificationResponse]` | ✅ PASS |
| **Work Orders** | `POST` | `/api/v1/work-orders/{id}/return` | `ReturnWorkOrderRequest` | `VerificationResponse` | `Envelope[VerificationResponse]` | ✅ PASS |
| **Notifications** | `GET` | `/api/v1/notifications` | `NotificationFilter` | `Notification[]` | `ListEnvelope[NotificationResponse]` | ✅ PASS |
| **Notifications** | `GET` | `/api/v1/notifications/unread-count` | None | `{ unreadCount: number }` | `Envelope[UnreadCountResponse]` | ✅ PASS |
| **Notifications** | `GET` | `/api/v1/notifications/summary` | None | `NotificationSummary` | `Envelope[NotificationSummaryResponse]` | ✅ PASS |
| **Notifications** | `PATCH` | `/api/v1/notifications/{id}/read` | None | `void` | `Envelope[NotificationResponse]` | ✅ PASS |
| **Notifications** | `POST` | `/api/v1/notifications/mark-all-read` | None | `void` | `Envelope[int]` | ✅ PASS |
| **Departments** | `GET` | `/api/v1/departments` | `{ page?, pageSize? }` | `Department[]` | `ListEnvelope[DepartmentResponse]` | ✅ PASS |
| **Departments** | `GET` | `/api/v1/departments/options` | None | `DepartmentOption[]` | `Envelope[list[DepartmentOption]]` | ✅ PASS |
| **Departments** | `GET` | `/api/v1/departments/{id}` | None | `Department` | `Envelope[DepartmentResponse]` | ✅ PASS |
| **Departments** | `POST` | `/api/v1/departments` | `DepartmentCreateRequest` | `Department` | `Envelope[DepartmentResponse]` | ✅ PASS |
| **Departments** | `PATCH` | `/api/v1/departments/{id}` | `DepartmentUpdateRequest` | `Department` | `Envelope[DepartmentResponse]` | ✅ PASS |
| **Departments** | `GET` | `/api/v1/departments/{id}/officers` | None | `DepartmentOfficer[]` | `Envelope[list[DepartmentOfficerItem]]` | ✅ PASS |
| **Departments** | `DELETE` | `/api/v1/departments/{deptId}/officers/{officerId}` | None | `void` | HTTP 204 No Content | ✅ PASS |
| **Reports** | `GET` | `/api/v1/dashboards/kpi` | `{ dateFrom?, dateTo?, departmentId? }` | `AnalyticsKpiSummary` | `Envelope[KpiDashboardResponse]` | ✅ PASS |
| **Reports** | `POST` | `/api/v1/reports` | `ReportGenerateRequest` | `ReportSummary` | `Envelope[ReportResponse]` | ✅ PASS |
| **Reports** | `GET` | `/api/v1/reports` | `ReportHistoryFilters` | `ReportSummary[]` | `ListEnvelope[ReportResponse]` | ✅ PASS |
| **Reports** | `GET` | `/api/v1/reports/{id}/export` | None | `Blob` (Binary file) | Direct File Response | ✅ PASS |
| **Reports** | `GET` | `/api/v1/report-schedules` | None | `ReportSchedule[]` | `Envelope[list[ReportScheduleResponse]]` | ✅ PASS |
| **Reports** | `POST` | `/api/v1/report-schedules` | `ReportScheduleCreateRequest` | `ReportSchedule` | `Envelope[ReportScheduleResponse]` | ✅ PASS |
| **Reports** | `PATCH` | `/api/v1/report-schedules/{id}` | `ReportScheduleUpdateRequest` | `ReportSchedule` | `Envelope[ReportScheduleResponse]` | ✅ PASS |
| **Reports** | `DELETE` | `/api/v1/report-schedules/{id}` | None | `void` | HTTP 204 No Content | ✅ PASS |
| **Escalations** | `GET` | `/api/v1/sla-policies/kpi-summary` | None | `EscalationKpiSummary` | `Envelope[EscalationKpiSummaryResponse]` | ✅ PASS |
| **Escalations** | `GET` | `/api/v1/sla-policies` | `{ page?, pageSize?, categoryId? }` | `SLAPolicy[]` | `ListEnvelope[SLAPolicyResponse]` | ✅ PASS |
| **Escalations** | `POST` | `/api/v1/sla-policies` | `CreateSLAPolicyRequest` | `SLAPolicy` | `Envelope[SLAPolicyResponse]` | ✅ PASS |
| **Escalations** | `PATCH` | `/api/v1/sla-policies/{id}` | `Partial<CreateSLAPolicyRequest>` | `SLAPolicy` | `Envelope[SLAPolicyResponse]` | ✅ PASS |
| **Escalations** | `GET` | `/api/v1/sla-policies/{id}/overdue-complaints` | None | `ComplaintResponse[]` | `Envelope[list[ComplaintResponse]]` | ✅ PASS |
| **Escalations** | `GET` | `/api/v1/sla-policies/{id}/chronic-complaints` | None | `ComplaintResponse[]` | `Envelope[list[ComplaintResponse]]` | ✅ PASS |
| **Categories** | `GET` | `/api/v1/categories` | None | `Category[]` | `Envelope[list[CategoryResponse]]` | ✅ PASS |
| **Locations** | `GET` | `/api/v1/complaints/{id}/location` | None | `LocationResponse` | `Envelope[LocationResponse]` | ✅ PASS |
| **Locations** | `PUT` | `/api/v1/complaints/{id}/location` | `LocationUpdateRequest` | `LocationResponse` | `Envelope[LocationResponse]` | ✅ PASS |
| **Locations** | `POST` | `/api/v1/locations/reverse-geocode` | `ReverseGeocodeRequest` | `GeocodeResponse` | `Envelope[GeocodeResponse]` | ✅ PASS |
| **Locations** | `POST` | `/api/v1/locations/validate` | `LocationValidateRequest` | `LocationValidateResponse` | `Envelope[LocationValidateResponse]` | ✅ PASS |
| **Media** | `POST` | `/api/v1/media` | Multipart (`file`, `entity_type`, `entity_id`) | `MediaResponse` | `Envelope[MediaResponse]` | ✅ PASS |
| **Media** | `GET` | `/api/v1/media/{id}` | None | `MediaResponse` | `Envelope[MediaResponse]` | ✅ PASS |
| **Media** | `DELETE` | `/api/v1/media/{id}` | None | `void` | HTTP 204 No Content | ✅ PASS |
