# Frontend API Inventory

This document details every exported API function in `frontend/frontend_code/src/`, including the HTTP method, endpoint URL, Request DTO, Response DTO, React Query hook, Component/Page, and reachable route.

---

## 1. Authentication Module (`src/modules/auth/`)

| Function Name | HTTP Method | Endpoint URL | Request DTO | Response DTO | Hook | Component/Page | Reachable Route |
|---|---|---|---|---|---|---|---|
| `authApi.login` | `POST` | `/auth/login` | `LoginRequest` (`email`, `password`) | `LoginResponse` | AuthContext `login` | `LoginPage.tsx` | `/login` |
| `authApi.logout` | `POST` | `/auth/logout` | None | `void` | AuthContext `logout` | `SidebarProfileCard.tsx` | All authenticated routes |
| `authApi.refreshToken` | `POST` | `/auth/token/refresh` | `{ refreshToken: string }` | `LoginResponse` | Axios interceptor | `api-client.ts` | All authenticated routes |
| `authApi.forgotPassword` | `POST` | `/auth/password/forgot` | `{ email: string }` | `void` | inline state | `ForgotPasswordPage.tsx` | `/forgot-password` |
| `authApi.resetPassword` | `POST` | `/auth/password/reset` | `{ token, newPassword }` | `void` | inline state | `ResetPasswordPage.tsx` | `/reset-password` |
| `UserService.register_citizen` | `POST` | `/users/register` | `RegisterRequest` | `RegisterResponseData` | inline state | `CitizenRegistrationForm.tsx` | `/register` |

---

## 2. Profile / User Management Module (`src/modules/profile/`)

| Function Name | HTTP Method | Endpoint URL | Request DTO | Response DTO | Hook | Component/Page | Reachable Route |
|---|---|---|---|---|---|---|---|
| `getProfile` | `GET` | `/users/me` | None | `UserProfile` | `useProfile` | `ProfilePage.tsx` | `/profile` |
| `updateProfile` | `PATCH` | `/users/{id}` | `UpdateProfileRequest` | `UserProfile` | `useUpdateProfile` | `ProfilePage.tsx` | `/profile` |
| `changePassword` | `PATCH` | `/users/{id}/password` | `ChangePasswordRequest` | `void` | `useChangePassword` | `ProfilePage.tsx` | `/profile` |

---

## 3. Complaints Module (`src/modules/complaints/`)

| Function Name | HTTP Method | Endpoint URL | Request DTO | Response DTO | Hook | Component/Page | Reachable Route |
|---|---|---|---|---|---|---|---|
| `complaintsApi.list` | `GET` | `/complaints` | `ListComplaintsParams` | `PaginatedResponse<ComplaintListItem>` | `useComplaints` | `ComplaintListPage.tsx`, `OfficerComplaintListPage.tsx` | `/complaints`, `/officer/complaints` |
| `createComplaint` | `POST` | `/complaints` | `CreateComplaintRequest` | `ComplaintDetail` | `useSubmitComplaint` | `SubmitComplaintPage.tsx` | `/complaints/submit` |
| `getComplaintById` | `GET` | `/complaints/{id}` | None | `ComplaintDetail` | `useComplaintDetail` | `ComplaintDetailPage.tsx` | `/complaints/:id` |
| `updateComplaint` | `PATCH` | `/complaints/{id}` | `UpdateComplaintRequest` | `ComplaintDetail` | `useUpdateComplaint` | `ReviewComplaintPage.tsx` | `/officer/complaints/:id/review` |
| `getComplaintHistory` | `GET` | `/complaints/{id}/history` | None | `ComplaintTimelineEvent[]` | `useComplaintDetail` | `ComplaintDetailPage.tsx` | `/complaints/:id` |
| `reopenComplaint` | `POST` | `/complaints/{id}/reopen` | `ReopenComplaintRequest` | `ComplaintDetail` | `useReopenComplaint` | `ComplaintDetailPage.tsx` | `/complaints/:id` |
| `complaintsApi.dashboardSummary` | `GET` | `/complaints/dashboard-summary` | None | `ComplaintDashboardSummary` | `useDashboardStats` | `CitizenDashboardPage.tsx` | `/dashboard` |
| `complaintsApi.officerDashboardSummary` | `GET` | `/complaints/officer-dashboard-summary` | None | `OfficerDashboardSummary` | inline state | `OfficerDashboardPage.tsx` | `/dashboard` |

---

## 4. Assignments Module (`src/modules/assignments/`)

| Function Name | HTTP Method | Endpoint URL | Request DTO | Response DTO | Hook | Component/Page | Reachable Route |
|---|---|---|---|---|---|---|---|
| `assignmentsApi.getAssignmentsForComplaint` | `GET` | `/complaints/{id}/assignments` | None | `Assignment[]` | `useAssignmentsForComplaint` | `OfficerComplaintListPage.tsx` | `/officer/complaints` |
| `assignmentsApi.createAssignment` | `POST` | `/complaints/{id}/assignments` | `CreateAssignmentRequest` | `Assignment` | `useCreateAssignment` | `ReviewComplaintPage.tsx` | `/officer/complaints/:id/review` |

---

## 5. Work Orders Module (`src/modules/work-orders/`)

| Function Name | HTTP Method | Endpoint URL | Request DTO | Response DTO | Hook | Component/Page | Reachable Route |
|---|---|---|---|---|---|---|---|
| `getWorkOrders` | `GET` | `/work-orders` | `WorkOrderFilterParams` | `PaginatedResponse<WorkOrder>` | `useWorkOrders` | `WorkOrderListPage.tsx` | `/work-orders` |
| `getWorkOrderById` | `GET` | `/work-orders/{id}` | None | `WorkOrder` | `useWorkOrderDetail` | `WorkOrderDetailPage.tsx` | `/work-orders/:id` |
| `createWorkOrder` | `POST` | `/assignments/{id}/work-orders` | `CreateWorkOrderPayload` | `WorkOrder` | `useCreateWorkOrder` | `CreateWorkOrderPage.tsx` | `/work-orders/create` |
| `uploadCompletionProof` | `POST` | `/work-orders/{id}/completion-proof` | `FormData` | `VerificationResponse` | `useUploadCompletionProof` | `UploadProofPage.tsx` | `/work-orders/:id/upload-proof` |
| `verifyWorkOrder` | `POST` | `/work-orders/{id}/verify` | `VerifyWorkOrderPayload` | `VerificationResponse` | `useVerifyWorkOrder` | `VerifyWorkOrderPage.tsx` | `/work-orders/:id/verify` |

---

## 6. Notifications Module (`src/modules/notifications/`)

| Function Name | HTTP Method | Endpoint URL | Request DTO | Response DTO | Hook | Component/Page | Reachable Route |
|---|---|---|---|---|---|---|---|
| `getNotifications` / `list` | `GET` | `/notifications` | `NotificationFilter` | `PaginatedResponse<Notification>` | `useNotifications` | `NotificationsPage.tsx` | `/notifications` |
| `getUnreadCount` | `GET` | `/notifications/unread-count` | None | `{ count: number }` | NotificationContext | `TopNavbar.tsx` | All authenticated routes |
| `markAsRead` / `markRead` | `PATCH` | `/notifications/{id}/read` | None | `void` | NotificationContext | `NotificationsPage.tsx` | `/notifications` |
| `markAllAsRead` | `POST` | `/notifications/mark-all-read` | None | `void` | NotificationContext | `NotificationsPage.tsx` | `/notifications` |

---

## 7. Departments Module (`src/modules/departments/`)

| Function Name | HTTP Method | Endpoint URL | Request DTO | Response DTO | Hook | Component/Page | Reachable Route |
|---|---|---|---|---|---|---|---|
| `departmentsApi.list` | `GET` | `/departments` | None | `ListEnvelope<Department>` | `useDepartments` | `DepartmentListPage.tsx` | `/departments` |
| `departmentsApi.getById` | `GET` | `/departments/{id}` | None | `Department` | inline state | `DepartmentDetailPage.tsx` | `/departments/:id` |
| `departmentsApi.create` | `POST` | `/departments` | `Partial<Department>` | `Department` | inline state | `CreateEditDepartmentPage.tsx` | `/departments/new` |
| `departmentsApi.update` | `PATCH` | `/departments/{id}` | `Partial<Department>` | `Department` | inline state | `CreateEditDepartmentPage.tsx` | `/departments/:id/edit` |
| `departmentsApi.getOfficers` | `GET` | `/departments/{id}/officers` | None | `DepartmentOfficer[]` | inline state | `DepartmentDetailPage.tsx` | `/departments/:id` |
| `departmentsApi.addOfficer` | `POST` | `/departments/{id}/officers` | `Partial<DepartmentOfficer>` | `DepartmentOfficer` | inline state | `DepartmentDetailPage.tsx` | `/departments/:id` |
| `departmentsApi.removeOfficer` | `DELETE` | `/departments/{deptId}/officers/{officerId}` | None | `void` | inline state | `DepartmentDetailPage.tsx` | `/departments/:id` |

---

## 8. Reports Module (`src/modules/reports/`)

| Function Name | HTTP Method | Endpoint URL | Request DTO | Response DTO | Hook | Component/Page | Reachable Route |
|---|---|---|---|---|---|---|---|
| `reportsApi.kpiSummary` | `GET` | `/dashboards/kpi` | None | `AnalyticsKpiSummary` | `useReports` | `ReportsPage.tsx` | `/reports` |
| `reportsApi.generateReport` | `POST` | `/reports` | `GenerateReportRequest` | `ReportSummary` | `useGenerateReport` | `ReportsPage.tsx` | `/reports` |
| `reportsApi.reportHistory` | `GET` | `/reports` | `ReportHistoryFilters` | `ListEnvelope<ReportSummary>` | `useReportHistory` | `ReportsPage.tsx` | `/reports` |
| `reportsApi.departmentOptions` | `GET` | `/departments/options` | None | `DepartmentOption[]` | `useDepartmentOptions` | `ReportsPage.tsx` | `/reports` |

---

## 9. Analytics Module (`src/modules/analytics/`)

| Function Name | HTTP Method | Endpoint URL | Request DTO | Response DTO | Hook | Component/Page | Reachable Route |
|---|---|---|---|---|---|---|---|
| `analyticsApi.kpis` | `GET` | `/dashboards/kpi` | `AnalyticsFilters` | `AnalyticsKpiResponse` | `useAnalytics` | `AnalyticsPage.tsx` | `/analytics` |

---

## 10. SLA Policies Module (`src/modules/escalations/`)

| Function Name | HTTP Method | Endpoint URL | Request DTO | Response DTO | Hook | Component/Page | Reachable Route |
|---|---|---|---|---|---|---|---|
| `escalationsApi.kpiSummary` | `GET` | `/sla-policies/kpi-summary` | None | `EscalationKpiSummary` | `useEscalationKpiSummary` | `EscalationMonitorPage.tsx` | `/escalations` |
| `escalationsApi.getSlaPolicies` | `GET` | `/sla-policies` | None | `ListEnvelope<SLAPolicy>` | `useSlaPolicies` | `SLAPolicyPage.tsx` | `/sla-policies` |
| `escalationsApi.createSlaPolicy` | `POST` | `/sla-policies` | `CreateSLAPolicyRequest` | `SLAPolicy` | `useCreateSlaPolicy` | `SLAPolicyPage.tsx` | `/sla-policies` |
| `escalationsApi.updateSlaPolicy` | `PATCH` | `/sla-policies/{id}` | `Partial<CreateSLAPolicyRequest>` | `SLAPolicy` | `useUpdateSlaPolicy` | `SLAPolicyPage.tsx` | `/sla-policies` |
