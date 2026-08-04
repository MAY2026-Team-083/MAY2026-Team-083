# Reachable API Matrix

This matrix traces every API function reachable through the application routing (`src/router.tsx`).

| Route | Page | Component | Hook | API Function | Backend Endpoint | Status |
|---|---|---|---|---|---|---|
| `/login` | `LoginPage.tsx` | `LoginForm` | `AuthContext` | `authApi.login` | `POST /api/v1/auth/login` | ✅ PASS |
| `/register` | `RegisterPage.tsx` | `CitizenRegistrationForm` | inline state | `UserService.register_citizen` | `POST /api/v1/users/register` | ✅ PASS |
| `/forgot-password` | `ForgotPasswordPage.tsx` | Form | inline state | `authApi.forgotPassword` | `POST /api/v1/auth/password/forgot` | ✅ PASS |
| `/reset-password` | `ResetPasswordPage.tsx` | Form | inline state | `authApi.resetPassword` | `POST /api/v1/auth/password/reset` | ✅ PASS |
| `/profile` | `ProfilePage.tsx` | `ProfileSideCard` | `useProfile` | `getProfile` | `GET /api/v1/users/me` | ✅ PASS |
| `/profile` | `ProfilePage.tsx` | Form | `useUpdateProfile` | `updateProfile` | `PATCH /api/v1/users/{id}` | ✅ PASS |
| `/profile` | `ProfilePage.tsx` | Password Form | `useChangePassword` | `changePassword` | `PATCH /api/v1/users/{id}/password` | ✅ PASS |
| `/dashboard` | `CitizenDashboardPage.tsx` | KPI Cards | `useDashboardStats` | `complaintsApi.dashboardSummary` | `GET /api/v1/complaints/dashboard-summary` | ✅ PASS |
| `/complaints` | `ComplaintListPage.tsx` | Table | `useComplaints` | `complaintsApi.list` | `GET /api/v1/complaints` | ✅ PASS |
| `/complaints/submit` | `SubmitComplaintPage.tsx` | Form | `useSubmitComplaint` | `createComplaint` | `POST /api/v1/complaints` | ✅ PASS |
| `/complaints/:id` | `ComplaintDetailPage.tsx` | Detail view | `useComplaintDetail` | `getComplaintById` | `GET /api/v1/complaints/{id}` | ✅ PASS |
| `/complaints/:id` | `ComplaintDetailPage.tsx` | Timeline | `useComplaintDetail` | `getComplaintHistory` | `GET /api/v1/complaints/{id}/history` | ✅ PASS |
| `/officer/complaints` | `OfficerComplaintListPage.tsx` | Table | `useAssignmentsForComplaint` | `assignmentsApi.getAssignmentsForComplaint` | `GET /api/v1/complaints/{id}/assignments` | ✅ PASS |
| `/officer/complaints/:id/review` | `ReviewComplaintPage.tsx` | Assignment Form | `useCreateAssignment` | `assignmentsApi.createAssignment` | `POST /api/v1/complaints/{id}/assignments` | ✅ PASS |
| `/work-orders` | `WorkOrderListPage.tsx` | Table | `useWorkOrders` | `getWorkOrders` | `GET /api/v1/work-orders` | ✅ PASS |
| `/work-orders/:id` | `WorkOrderDetailPage.tsx` | Detail view | `useWorkOrderDetail` | `getWorkOrderById` | `GET /api/v1/work-orders/{id}` | ✅ PASS |
| `/work-orders/create` | `CreateWorkOrderPage.tsx` | Form | `useCreateWorkOrder` | `createWorkOrder` | `POST /api/v1/assignments/{id}/work-orders` | ✅ PASS |
| `/work-orders/:id/upload-proof` | `UploadProofPage.tsx` | Form | `useUploadCompletionProof` | `uploadCompletionProof` | `POST /api/v1/work-orders/{id}/completion-proof` | ✅ PASS |
| `/work-orders/:id/verify` | `VerifyWorkOrderPage.tsx` | Form | `useVerifyWorkOrder` | `verifyWorkOrder` | `POST /api/v1/work-orders/{id}/verify` | ✅ PASS |
| `/notifications` | `NotificationsPage.tsx` | List | `useNotifications` | `getNotifications` | `GET /api/v1/notifications` | ✅ PASS |
| Top Navbar | `TopNavbar.tsx` | Bell Badge | `NotificationContext` | `getUnreadCount` | `GET /api/v1/notifications/unread-count` | ✅ PASS |
| `/departments` | `DepartmentListPage.tsx` | Table | `useDepartments` | `departmentsApi.list` | `GET /api/v1/departments` | ✅ PASS |
| `/departments/:id` | `DepartmentDetailPage.tsx` | Detail view | inline state | `departmentsApi.getById` | `GET /api/v1/departments/{id}` | ✅ PASS |
| `/reports` | `ReportsPage.tsx` | Analytics | `useReports` | `reportsApi.kpiSummary` | `GET /api/v1/dashboards/kpi` | ✅ PASS |
| `/analytics` | `AnalyticsPage.tsx` | BI Grid | `useAnalytics` | `analyticsApi.kpis` | `GET /api/v1/dashboards/kpi` | ✅ PASS |
| `/sla-policies` | `SLAPolicyPage.tsx` | Table | `useSlaPolicies` | `escalationsApi.getSlaPolicies` | `GET /api/v1/sla-policies` | ✅ PASS |
| `/escalations` | `EscalationMonitorPage.tsx` | Summary | `useEscalationKpiSummary` | `escalationsApi.kpiSummary` | `GET /api/v1/sla-policies/kpi-summary` | ✅ PASS |
