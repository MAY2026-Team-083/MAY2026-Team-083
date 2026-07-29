/* ──────────────────────────────────────────────────────────────────────────
   Application router – merged & fully modernized implementation
   ──────────────────────────────────────────────────────────────────────── */

import { createBrowserRouter } from "react-router-dom";

/* Public / Error pages */
import { LandingPage }    from "@/pages/LandingPage";
import { NotFoundPage, ForbiddenPage } from "@/pages/ErrorPages";
import { DesignSystemPage } from "@/pages/DesignSystemPage";
import { ROUTES } from "@/config/routes";

import { RouteErrorFallback } from "@/components/feedback/RouteErrorFallback";

/* Layouts */
import { AppShell }    from "@/layouts/AppShell";
import { PublicLayout } from "@/layouts/PublicLayout";

/* Auth */
import { ProtectedRoute }         from "@/modules/auth/components/ProtectedRoute";
import { LoginPage }              from "@/modules/auth/pages/LoginPage";
import { RegisterPage }           from "@/modules/auth/pages/RegisterPage";
import { FirstLoginPasswordPage } from "@/modules/auth/pages/FirstLoginPasswordPage";

/* Feature routers / pages */
import { DashboardRouter }       from "@/modules/dashboard/DashboardRouter";
import { AnalyticsPage }         from "@/modules/analytics/pages/AnalyticsPage";
import { ReportsPage }           from "@/modules/reports/pages/ReportsPage";
import { ReportSchedulesPage }   from "@/modules/reports/pages/ReportSchedulesPage";
import { EscalationMonitorPage } from "@/modules/escalations/pages/EscalationMonitorPage";
import { SLAPolicyPage }         from "@/modules/escalations/pages/SLAPolicyPage";
import { NotificationsPage }     from "@/modules/notifications/pages/NotificationsPage";

/* Complaint pages */
import { ComplaintListPage }   from "@/modules/complaints/pages/ComplaintListPage";
import { ComplaintDetailPage } from "@/modules/complaints/pages/ComplaintDetailPage";
import { SubmitComplaintPage } from "@/modules/complaints/pages/SubmitComplaintPage";
import { PublicTrackerPage }   from "@/modules/complaints/pages/PublicTrackerPage";

/* Work-order pages (fully modernized) */
import { ReviewComplaintPage }      from "@/modules/work-orders/pages/ReviewComplaintPage";
import { CreateWorkOrderPage }      from "@/modules/work-orders/pages/CreateWorkOrderPage";
import { WorkOrderListPage }        from "@/modules/work-orders/pages/WorkOrderListPage";
import { WorkOrderBatchesPage }     from "@/modules/work-orders/pages/WorkOrderBatchesPage";
import { VerifyWorkOrderPage }      from "@/modules/work-orders/pages/VerifyWorkOrderPage";
import { UploadProofPage }          from "@/modules/work-orders/pages/UploadProofPage";
import { WorkOrderDetailPage }      from "@/modules/work-orders/pages/WorkOrderDetailPage";

/* Department pages (fully modernized) */
import { DepartmentListPage }       from "@/modules/departments/pages/DepartmentListPage";
import { CreateEditDepartmentPage } from "@/modules/departments/pages/CreateEditDepartmentPage";
import { DepartmentDetailPage }     from "@/modules/departments/pages/DepartmentDetailPage";

import { TenderListPage }        from "@/modules/tenders/pages/TenderListPage";
import { TenderDetailPage }      from "@/modules/tenders/pages/TenderDetailPage";
import { ProjectListPage }       from "@/modules/projects/pages/ProjectListPage";
import { ProjectDetailPage }      from "@/modules/projects/pages/ProjectDetailPage";

/* Simple placeholder for not-yet-implemented screens */
const Placeholder = ({ title }: { title: string }) => (
  <div className="p-8 text-on-surface">
    <h1 className="text-display">{title}</h1>
    <p className="text-body-md mt-2 text-on-surface-variant">Coming soon…</p>
  </div>
);

/* ──────────────────────────────────────────────────────────────────────── */
export const router = createBrowserRouter([

  /* ── Landing page (no auth required, no sidebar) ──────────────────── */
  { path: ROUTES.LANDING,       element: <LandingPage /> },

  /* ── Error / utility pages (no auth required) ───────────────────── */
  { path: "/403",               element: <ForbiddenPage /> },
  { path: "/design-system",     element: <DesignSystemPage /> },

  /* ── Public routes (no sidebar) ────────────────────────────────────────────── */
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorFallback />,
    children: [
      { path: ROUTES.LOGIN,           element: <LoginPage /> },
      { path: ROUTES.REGISTER,        element: <RegisterPage /> },
      { path: ROUTES.FORGOT_PASSWORD, element: <Placeholder title="Forgot Password" /> },
      { path: ROUTES.RESET_PASSWORD,  element: <Placeholder title="Reset Password" /> },
      { path: ROUTES.SET_PASSWORD,    element: <FirstLoginPasswordPage /> },
      { path: ROUTES.TRACK_COMPLAINT, element: <PublicTrackerPage /> },
    ],
  },

  /* ── Authenticated routes (sidebar + top-nav shell) ──────────────────── */
  {
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    errorElement: <RouteErrorFallback />,
    children: [
      /* Dashboard – delegated to role-aware router */
      { path: "/dashboard", element: <DashboardRouter /> },

      /* ── Complaints ───────────────────────────────────────────────────── */
      { path: ROUTES.COMPLAINT_LIST,    element: <ComplaintListPage /> },
      { path: ROUTES.SUBMIT_COMPLAINT,  element: <SubmitComplaintPage /> },
      { path: ROUTES.COMPLAINT_DETAIL,  element: <ComplaintDetailPage /> },
      /* Review & Assignment */
      { path: "/complaints/:id/review", element: <ReviewComplaintPage /> },

      /* ── Work Orders ──────────────────────────────────────────────────── */
      { path: ROUTES.WORK_ORDER_LIST,   element: <WorkOrderListPage /> },
      { path: ROUTES.CREATE_WORK_ORDER, element: <CreateWorkOrderPage /> },
      { path: "/work-orders/:id",       element: <WorkOrderDetailPage /> },
      { path: "/work-orders/:id/verify", element: <VerifyWorkOrderPage /> },
      { path: "/work-orders/:id/proof",  element: <UploadProofPage /> },
      { path: ROUTES.WORK_ORDER_BATCHES, element: <WorkOrderBatchesPage /> },

      /* ── Analytics ───────────────────────────────────────────────────── */
      { path: ROUTES.ANALYTICS, element: <AnalyticsPage /> },

      /* ── Departments (fully modernized) ───────────────────────────────── */
      { path: ROUTES.DEPARTMENTS,   element: <DepartmentListPage /> },
      { path: "/departments/new",   element: <CreateEditDepartmentPage /> },
      { path: "/departments/:id",   element: <DepartmentDetailPage /> },

      /* ── Reports ─────────────────────────────────────────────────────── */
      { path: ROUTES.REPORTS,          element: <ReportsPage /> },
      { path: ROUTES.REPORT_SCHEDULES, element: <ReportSchedulesPage /> },
      { path: ROUTES.SLA_POLICIES,     element: <SLAPolicyPage /> },

      /* ── Tenders & Projects (ERD Compliant) ────────────────────────── */
      { path: ROUTES.TENDERS,          element: <TenderListPage /> },
      { path: "/tenders/:id",          element: <TenderDetailPage /> },
      { path: ROUTES.PROJECTS,         element: <ProjectListPage /> },
      { path: "/projects/:id",         element: <ProjectDetailPage /> },

      /* ── Escalations & Profile ───────────────────────────────────────── */
      { path: ROUTES.ESCALATIONS, element: <EscalationMonitorPage /> },
      { path: ROUTES.PROFILE,     element: <Placeholder title="Profile" /> },

      /* ── Notifications ───────────────────────────────────────────────── */
      { path: ROUTES.NOTIFICATIONS, element: <NotificationsPage /> },
    ],
  },

  /* ── Fallback routes ────────────────────────────────────────────────────── */
  { path: "*", element: <NotFoundPage /> },
]);