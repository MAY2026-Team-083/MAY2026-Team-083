/* ──────────────────────────────────────────────────────────────────────────
   Application router – merged & fully modernized implementation
   ──────────────────────────────────────────────────────────────────────── */

import { createBrowserRouter, Navigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";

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
import { EscalationMonitorPage } from "@/modules/escalations/pages/EscalationMonitorPage";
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

/* Simple placeholder for not-yet-implemented screens */
const Placeholder = ({ title }: { title: string }) => (
  <div className="p-8 text-on-surface">
    <h1 className="text-display">{title}</h1>
    <p className="text-body-md mt-2 text-on-surface-variant">Coming soon…</p>
  </div>
);

/* ──────────────────────────────────────────────────────────────────────── */
export const router = createBrowserRouter([

  /* ── Public routes (no sidebar) ──────────────────────────────────────── */
  {
    element: <PublicLayout />,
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
    children: [
      /* Dashboard – delegated to role-aware router */
      { path: "/dashboard", element: <DashboardRouter /> },

      /* ── Complaints ───────────────────────────────────────────────────── */
      { path: ROUTES.COMPLAINT_LIST,    element: <ComplaintListPage /> },
      { path: ROUTES.SUBMIT_COMPLAINT,  element: <SubmitComplaintPage /> },
      { path: ROUTES.COMPLAINT_DETAIL,  element: <ComplaintDetailPage /> },
      /* Review & Assignment – replaces placeholder */
      { path: "/complaints/:id/review", element: <ReviewComplaintPage /> },

      /* ── Work Orders ──────────────────────────────────────────────────── */
      /* Work Order list – replaces placeholder */
      { path: ROUTES.WORK_ORDER_LIST,   element: <WorkOrderListPage /> },
      /* Create Work Order – already modernized */
      { path: ROUTES.CREATE_WORK_ORDER, element: <CreateWorkOrderPage /> },
      /* Work Order detail placeholder (detail page not yet in scope) */
      { path: "/work-orders/:id",       element: <Placeholder title="Work Order Detail" /> },
      /* Completion verification – replaces placeholder */
      { path: "/work-orders/:id/verify", element: <VerifyWorkOrderPage /> },
      /* Upload proof */
      { path: "/work-orders/:id/proof",  element: <UploadProofPage /> },
      /* Batch planner – already modernized */
      { path: ROUTES.WORK_ORDER_BATCHES, element: <WorkOrderBatchesPage /> },

      /* ── Analytics ───────────────────────────────────────────────────── */
      { path: ROUTES.ANALYTICS, element: <AnalyticsPage /> },

      /* ── Departments ─────────────────────────────────────────────────── */
      { path: ROUTES.DEPARTMENTS,   element: <Placeholder title="Departments" /> },
      { path: "/departments/new",   element: <Placeholder title="Create Department" /> },
      { path: "/departments/:id",   element: <Placeholder title="Department Detail" /> },

      /* ── Reports ─────────────────────────────────────────────────────── */
      { path: ROUTES.REPORTS,          element: <ReportsPage /> },
      { path: ROUTES.REPORT_SCHEDULES, element: <Placeholder title="Report Schedules" /> },
      { path: ROUTES.SLA_POLICIES,     element: <Placeholder title="SLA Policies" /> },

      /* ── Escalations & Profile ───────────────────────────────────────── */
      { path: ROUTES.ESCALATIONS, element: <EscalationMonitorPage /> },
      { path: ROUTES.PROFILE,     element: <Placeholder title="Profile" /> },

      /* ── Notifications ───────────────────────────────────────────────── */
      { path: ROUTES.NOTIFICATIONS, element: <NotificationsPage /> },
    ],
  },

  /* ── Fallback routes ──────────────────────────────────────────────────── */
  { path: "/", element: <Navigate to={ROUTES.LOGIN} replace /> },
  { path: "*", element: <Placeholder title="404 — Page Not Found" /> },
]);