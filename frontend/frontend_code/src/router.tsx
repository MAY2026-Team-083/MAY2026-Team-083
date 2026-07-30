/* ──────────────────────────────────────────────────────────────────────────
   Application router – RBAC Protected & Modernized Implementation
   ──────────────────────────────────────────────────────────────────────── */

import { createBrowserRouter } from "react-router-dom";

/* Public / Error pages */
import { LandingPage }    from "@/pages/LandingPage";
import { NotFoundPage, ForbiddenPage } from "@/pages/ErrorPages";
import { DesignSystemPage } from "@/pages/DesignSystemPage";
import { ROUTES } from "@/config/routes";
import { UserRole } from "@/types/enums";

import { RouteErrorFallback } from "@/components/feedback/RouteErrorFallback";

/* Layouts */
import { AppShell }    from "@/layouts/AppShell";
import { PublicLayout } from "@/layouts/PublicLayout";
import { RoleGuard }   from "@/layouts/RoleGuard";

/* Auth */
import { ProtectedRoute }         from "@/modules/auth/components/ProtectedRoute";
import { LoginPage }              from "@/modules/auth/pages/LoginPage";
import { RegisterPage }           from "@/modules/auth/pages/RegisterPage";
import { ForgotPasswordPage }     from "@/modules/auth/pages/ForgotPasswordPage";
import { ResetPasswordPage }      from "@/modules/auth/pages/ResetPasswordPage";
import { FirstLoginPasswordPage } from "@/modules/auth/pages/FirstLoginPasswordPage";

/* Feature routers / pages */
import { DashboardRouter }       from "@/modules/dashboard/DashboardRouter";
import { AnalyticsPage }         from "@/modules/analytics/pages/AnalyticsPage";
import { ReportsPage }           from "@/modules/reports/pages/ReportsPage";
import { ReportSchedulesPage }   from "@/modules/reports/pages/ReportSchedulesPage";
import { EscalationMonitorPage } from "@/modules/escalations/pages/EscalationMonitorPage";
import { SLAPolicyPage }         from "@/modules/escalations/pages/SLAPolicyPage";
import { NotificationsPage }     from "@/modules/notifications/pages/NotificationsPage";
import { ProfilePage }           from "@/modules/profile/pages/ProfilePage";

/* Complaint pages */
import { ComplaintListPage }   from "@/modules/complaints/pages/ComplaintListPage";
import { ComplaintDetailPage } from "@/modules/complaints/pages/ComplaintDetailPage";
import { SubmitComplaintPage } from "@/modules/complaints/pages/SubmitComplaintPage";
import { PublicTrackerPage }   from "@/modules/complaints/pages/PublicTrackerPage";

/* Work-order pages */
import { ReviewComplaintPage }      from "@/modules/work-orders/pages/ReviewComplaintPage";
import { CreateWorkOrderPage }      from "@/modules/work-orders/pages/CreateWorkOrderPage";
import { WorkOrderListPage }        from "@/modules/work-orders/pages/WorkOrderListPage";
import { WorkOrderBatchesPage }     from "@/modules/work-orders/pages/WorkOrderBatchesPage";
import { VerifyWorkOrderPage }      from "@/modules/work-orders/pages/VerifyWorkOrderPage";
import { UploadProofPage }          from "@/modules/work-orders/pages/UploadProofPage";
import { WorkOrderDetailPage }      from "@/modules/work-orders/pages/WorkOrderDetailPage";

/* Department pages */
import { DepartmentListPage }       from "@/modules/departments/pages/DepartmentListPage";
import { CreateEditDepartmentPage } from "@/modules/departments/pages/CreateEditDepartmentPage";
import { DepartmentDetailPage }     from "@/modules/departments/pages/DepartmentDetailPage";

import { TenderListPage }        from "@/modules/tenders/pages/TenderListPage";
import { TenderDetailPage }      from "@/modules/tenders/pages/TenderDetailPage";
import { ProjectListPage }       from "@/modules/projects/pages/ProjectListPage";
import { ProjectDetailPage }      from "@/modules/projects/pages/ProjectDetailPage";

/* ── Role Permission Helper Sets ────────────────────────────────────────── */
const ALL_ROLES = [
  UserRole.CITIZEN,
  UserRole.DEPARTMENT_OFFICER,
  UserRole.EXECUTION_PROVIDER,
  UserRole.GOVERNMENT_ANALYST,
];

const COMPLAINT_VIEW_ROLES = [
  UserRole.CITIZEN,
  UserRole.DEPARTMENT_OFFICER,
  UserRole.GOVERNMENT_ANALYST,
];

const WORK_ORDER_VIEW_ROLES = [
  UserRole.DEPARTMENT_OFFICER,
  UserRole.EXECUTION_PROVIDER,
  UserRole.GOVERNMENT_ANALYST,
];

const OFFICER_ROLES = [
  UserRole.DEPARTMENT_OFFICER,
];

const ANALYST_ROLES = [
  UserRole.GOVERNMENT_ANALYST,
];

const TENDER_AND_PROJECT_ROLES = [
  UserRole.DEPARTMENT_OFFICER,
  UserRole.GOVERNMENT_ANALYST,
  UserRole.EXECUTION_PROVIDER,
];

/* ──────────────────────────────────────────────────────────────────────── */
export const router = createBrowserRouter([

  /* ── Landing page ────────────────────────────────────────────────── */
  { path: ROUTES.LANDING,       element: <LandingPage /> },

  /* ── Error / utility pages ───────────────────────────────────────── */
  { path: "/403",               element: <ForbiddenPage /> },
  { path: "/design-system",     element: <DesignSystemPage /> },

  /* ── Public routes ───────────────────────────────────────────────── */
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorFallback />,
    children: [
      { path: ROUTES.LOGIN,           element: <LoginPage /> },
      { path: ROUTES.REGISTER,        element: <RegisterPage /> },
      { path: ROUTES.FORGOT_PASSWORD, element: <ForgotPasswordPage /> },
      { path: ROUTES.RESET_PASSWORD,  element: <ResetPasswordPage /> },
      { path: ROUTES.SET_PASSWORD,    element: <FirstLoginPasswordPage /> },
      { path: ROUTES.TRACK_COMPLAINT, element: <PublicTrackerPage /> },
    ],
  },

  /* ── Authenticated & Role Protected Routes ───────────────────────── */
  {
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    errorElement: <RouteErrorFallback />,
    children: [
      /* Dashboard – delegates to role-aware router */
      { path: "/dashboard", element: <DashboardRouter /> },
      { path: "/vendor/dashboard", element: <DashboardRouter /> },

      /* ── Complaints ───────────────────────────────────────────────── */
      {
        path: ROUTES.TRACK_COMPLAINT,
        element: <RoleGuard allow={ALL_ROLES}><PublicTrackerPage /></RoleGuard>,
      },
      {
        path: ROUTES.COMPLAINT_LIST,
        element: <RoleGuard allow={COMPLAINT_VIEW_ROLES}><ComplaintListPage /></RoleGuard>,
      },
      {
        path: ROUTES.SUBMIT_COMPLAINT,
        element: <RoleGuard allow={[UserRole.CITIZEN]}><SubmitComplaintPage /></RoleGuard>,
      },
      {
        path: ROUTES.COMPLAINT_DETAIL,
        element: <RoleGuard allow={COMPLAINT_VIEW_ROLES}><ComplaintDetailPage /></RoleGuard>,
      },
      {
        path: "/complaints/:id/review",
        element: <RoleGuard allow={OFFICER_ROLES}><ReviewComplaintPage /></RoleGuard>,
      },

      /* ── Work Orders ──────────────────────────────────────────────── */
      {
        path: ROUTES.WORK_ORDER_LIST,
        element: <RoleGuard allow={WORK_ORDER_VIEW_ROLES}><WorkOrderListPage /></RoleGuard>,
      },
      {
        path: ROUTES.CREATE_WORK_ORDER,
        element: <RoleGuard allow={OFFICER_ROLES}><CreateWorkOrderPage /></RoleGuard>,
      },
      {
        path: "/work-orders/:id",
        element: <RoleGuard allow={WORK_ORDER_VIEW_ROLES}><WorkOrderDetailPage /></RoleGuard>,
      },
      {
        path: "/work-orders/:id/verify",
        element: <RoleGuard allow={OFFICER_ROLES}><VerifyWorkOrderPage /></RoleGuard>,
      },
      {
        path: "/work-orders/:id/proof",
        element: <RoleGuard allow={[UserRole.EXECUTION_PROVIDER]}><UploadProofPage /></RoleGuard>,
      },
      {
        path: ROUTES.WORK_ORDER_BATCHES,
        element: <RoleGuard allow={OFFICER_ROLES}><WorkOrderBatchesPage /></RoleGuard>,
      },

      /* ── Analytics (ANALYST ONLY) ─────────────────────────────────── */
      {
        path: ROUTES.ANALYTICS,
        element: <RoleGuard allow={ANALYST_ROLES}><AnalyticsPage /></RoleGuard>,
      },

      /* ── Departments (ANALYST ONLY) ───────────────────────────────── */
      {
        path: ROUTES.DEPARTMENTS,
        element: <RoleGuard allow={ANALYST_ROLES}><DepartmentListPage /></RoleGuard>,
      },
      {
        path: "/departments/new",
        element: <RoleGuard allow={ANALYST_ROLES}><CreateEditDepartmentPage /></RoleGuard>,
      },
      {
        path: "/departments/:id",
        element: <RoleGuard allow={ANALYST_ROLES}><DepartmentDetailPage /></RoleGuard>,
      },

      /* ── Reports (ANALYST ONLY) ───────────────────────────────────── */
      {
        path: ROUTES.REPORTS,
        element: <RoleGuard allow={ANALYST_ROLES}><ReportsPage /></RoleGuard>,
      },
      {
        path: ROUTES.REPORT_SCHEDULES,
        element: <RoleGuard allow={ANALYST_ROLES}><ReportSchedulesPage /></RoleGuard>,
      },
      {
        path: ROUTES.SLA_POLICIES,
        element: <RoleGuard allow={ANALYST_ROLES}><SLAPolicyPage /></RoleGuard>,
      },
      {
        path: ROUTES.ESCALATIONS,
        element: <RoleGuard allow={ANALYST_ROLES}><EscalationMonitorPage /></RoleGuard>,
      },

      /* ── Tenders & Projects ───────────────────────────────────────── */
      {
        path: ROUTES.TENDERS,
        element: <RoleGuard allow={TENDER_AND_PROJECT_ROLES}><TenderListPage /></RoleGuard>,
      },
      {
        path: "/tenders/:id",
        element: <RoleGuard allow={TENDER_AND_PROJECT_ROLES}><TenderDetailPage /></RoleGuard>,
      },
      {
        path: ROUTES.PROJECTS,
        element: <RoleGuard allow={TENDER_AND_PROJECT_ROLES}><ProjectListPage /></RoleGuard>,
      },
      {
        path: "/projects/:id",
        element: <RoleGuard allow={TENDER_AND_PROJECT_ROLES}><ProjectDetailPage /></RoleGuard>,
      },

      /* ── Profile & Notifications (ALL ROLES) ──────────────────────── */
      {
        path: ROUTES.PROFILE,
        element: <RoleGuard allow={ALL_ROLES}><ProfilePage /></RoleGuard>,
      },
      {
        path: ROUTES.NOTIFICATIONS,
        element: <RoleGuard allow={ALL_ROLES}><NotificationsPage /></RoleGuard>,
      },
    ],
  },

  /* ── Fallback routes ─────────────────────────────────────────────── */
  { path: "*", element: <NotFoundPage /> },
]);