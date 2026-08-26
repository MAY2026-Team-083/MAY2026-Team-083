/* ──────────────────────────────────────────────────────────────────────────
   Application router – RBAC Protected & Modernized Implementation
   ──────────────────────────────────────────────────────────────────────── */

import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";

/* Public / Error pages */
import { LandingPage }    from "@/pages/LandingPage";
import { NotFoundPage, ForbiddenPage } from "@/pages/ErrorPages";
import { ROUTES } from "@/config/routes";
import { UserRole } from "@/types/enums";

import { RouteErrorFallback } from "@/components/feedback/RouteErrorFallback";
import { LoadingSpinner } from "@/components/feedback/LoadingSpinner";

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

import { PolicyPage } from "@/modules/static/pages/PolicyPage";

/* Feature routers / pages */
import { DashboardRouter }       from "@/modules/dashboard/DashboardRouter";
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

/* Lazy-loaded heavy modules for bundle splitting */
const AnalyticsPage         = lazy(() => import("@/modules/analytics/pages/AnalyticsPage").then((m) => ({ default: m.AnalyticsPage })));
const ReportsPage           = lazy(() => import("@/modules/reports/pages/ReportsPage").then((m) => ({ default: m.ReportsPage })));
const ReportSchedulesPage   = lazy(() => import("@/modules/reports/pages/ReportSchedulesPage").then((m) => ({ default: m.ReportSchedulesPage })));
const EscalationMonitorPage = lazy(() => import("@/modules/escalations/pages/EscalationMonitorPage").then((m) => ({ default: m.EscalationMonitorPage })));
const SLAPolicyPage         = lazy(() => import("@/modules/escalations/pages/SLAPolicyPage").then((m) => ({ default: m.SLAPolicyPage })));
const DepartmentListPage       = lazy(() => import("@/modules/departments/pages/DepartmentListPage").then((m) => ({ default: m.DepartmentListPage })));
const CreateEditDepartmentPage = lazy(() => import("@/modules/departments/pages/CreateEditDepartmentPage").then((m) => ({ default: m.CreateEditDepartmentPage })));
const DepartmentDetailPage     = lazy(() => import("@/modules/departments/pages/DepartmentDetailPage").then((m) => ({ default: m.DepartmentDetailPage })));
const TenderListPage        = lazy(() => import("@/modules/tenders/pages/TenderListPage").then((m) => ({ default: m.TenderListPage })));
const TenderDetailPage      = lazy(() => import("@/modules/tenders/pages/TenderDetailPage").then((m) => ({ default: m.TenderDetailPage })));
const ProjectListPage       = lazy(() => import("@/modules/projects/pages/ProjectListPage").then((m) => ({ default: m.ProjectListPage })));
const ProjectDetailPage      = lazy(() => import("@/modules/projects/pages/ProjectDetailPage").then((m) => ({ default: m.ProjectDetailPage })));

function LazyLoad({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="p-8 flex items-center justify-center min-h-[400px]"><LoadingSpinner size="lg" /></div>}>
      {children}
    </Suspense>
  );
}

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

const OFFICER_AND_ANALYST_ROLES = [
  UserRole.DEPARTMENT_OFFICER,
  UserRole.GOVERNMENT_ANALYST,
];


export const router = createBrowserRouter([
  /* ── Public Landing Page ─────────────────────────────────────────── */
  {
    path: ROUTES.LANDING,
    element: <LandingPage />,
    errorElement: <RouteErrorFallback />,
  },

  /* ── Public Auth & Standalone Routes ─────────────────────────────── */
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
      { path: ROUTES.TERMS,           element: <PolicyPage type="terms" /> },
      { path: ROUTES.PRIVACY,         element: <PolicyPage type="privacy" /> },
      { path: ROUTES.EXEC_AGREEMENT,  element: <PolicyPage type="agreement" /> },
      { path: ROUTES.EXEC_COMPLIANCE, element: <PolicyPage type="compliance" /> },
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

      /* ── Work Orders ──────────────────────────────────────────────── */
      {
        path: ROUTES.WORK_ORDER_LIST,
        element: <RoleGuard allow={WORK_ORDER_VIEW_ROLES}><WorkOrderListPage /></RoleGuard>,
      },
      {
        path: ROUTES.REVIEW_COMPLAINT,
        element: <RoleGuard allow={OFFICER_ROLES}><ReviewComplaintPage /></RoleGuard>,
      },
      {
        path: ROUTES.CREATE_WORK_ORDER,
        element: <RoleGuard allow={OFFICER_ROLES}><CreateWorkOrderPage /></RoleGuard>,
      },
      {
        path: ROUTES.WORK_ORDER_BATCHES,
        element: <RoleGuard allow={OFFICER_ROLES}><WorkOrderBatchesPage /></RoleGuard>,
      },
      {
        path: ROUTES.VERIFY_WORK_ORDER,
        element: <RoleGuard allow={OFFICER_ROLES}><VerifyWorkOrderPage /></RoleGuard>,
      },
      {
        path: ROUTES.UPLOAD_PROOF,
        element: <RoleGuard allow={[UserRole.EXECUTION_PROVIDER]}><UploadProofPage /></RoleGuard>,
      },
      {
        path: ROUTES.WORK_ORDER_DETAIL,
        element: <RoleGuard allow={WORK_ORDER_VIEW_ROLES}><WorkOrderDetailPage /></RoleGuard>,
      },

      /* ── Departments ──────────────────────────────────────────────── */
      {
        path: ROUTES.DEPARTMENTS,
        element: <RoleGuard allow={OFFICER_AND_ANALYST_ROLES}><LazyLoad><DepartmentListPage /></LazyLoad></RoleGuard>,
      },
      {
        path: ROUTES.CREATE_DEPARTMENT,
        element: <RoleGuard allow={ANALYST_ROLES}><LazyLoad><CreateEditDepartmentPage /></LazyLoad></RoleGuard>,
      },
      {
        path: ROUTES.DEPARTMENT_DETAIL,
        element: <RoleGuard allow={ALL_ROLES}><LazyLoad><DepartmentDetailPage /></LazyLoad></RoleGuard>,
      },

      /* ── Tenders & Procurement ─────────────────────────────────────── */
      {
        path: ROUTES.TENDERS,
        element: <RoleGuard allow={ALL_ROLES}><LazyLoad><TenderListPage /></LazyLoad></RoleGuard>,
      },
      {
        path: ROUTES.TENDER_DETAIL,
        element: <RoleGuard allow={ALL_ROLES}><LazyLoad><TenderDetailPage /></LazyLoad></RoleGuard>,
      },

      /* ── Projects ─────────────────────────────────────────────────── */
      {
        path: ROUTES.PROJECTS,
        element: <RoleGuard allow={ALL_ROLES}><LazyLoad><ProjectListPage /></LazyLoad></RoleGuard>,
      },
      {
        path: ROUTES.PROJECT_DETAIL,
        element: <RoleGuard allow={ALL_ROLES}><LazyLoad><ProjectDetailPage /></LazyLoad></RoleGuard>,
      },

      /* ── Analytics & Governance BI ────────────────────────────────── */
      {
        path: ROUTES.ANALYTICS,
        element: <RoleGuard allow={OFFICER_AND_ANALYST_ROLES}><LazyLoad><AnalyticsPage /></LazyLoad></RoleGuard>,
      },
      {
        path: ROUTES.REPORTS,
        element: <RoleGuard allow={OFFICER_AND_ANALYST_ROLES}><LazyLoad><ReportsPage /></LazyLoad></RoleGuard>,
      },
      {
        path: ROUTES.REPORT_SCHEDULES,
        element: <RoleGuard allow={OFFICER_AND_ANALYST_ROLES}><LazyLoad><ReportSchedulesPage /></LazyLoad></RoleGuard>,
      },
      {
        path: ROUTES.ESCALATIONS,
        element: <RoleGuard allow={OFFICER_AND_ANALYST_ROLES}><LazyLoad><EscalationMonitorPage /></LazyLoad></RoleGuard>,
      },
      {
        path: ROUTES.SLA_POLICIES,
        element: <RoleGuard allow={OFFICER_AND_ANALYST_ROLES}><LazyLoad><SLAPolicyPage /></LazyLoad></RoleGuard>,
      },


      /* ── Notifications & Profile ───────────────────────────────────── */
      {
        path: ROUTES.NOTIFICATIONS,
        element: <RoleGuard allow={ALL_ROLES}><NotificationsPage /></RoleGuard>,
      },
      {
        path: ROUTES.PROFILE,
        element: <RoleGuard allow={ALL_ROLES}><ProfilePage /></RoleGuard>,
      },
    ],
  },

  /* ── Fallbacks ───────────────────────────────────────────────────── */
  { path: "/forbidden", element: <ForbiddenPage /> },
  { path: "*",          element: <NotFoundPage /> },
]);