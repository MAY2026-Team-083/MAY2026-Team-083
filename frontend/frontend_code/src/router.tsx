/* ──────────────────────────────────────────────────────────────────────────
   Application router – merged implementation
   • Combines the original dev router (which used a placeholder layout) with
     the feature‑branch routes (DashboardRouter, AnalyticsPage, ReportsPage,
     NotificationsPage, etc.).
   • Keeps the public‑only routes under `PublicLayout`.
   • Wraps all authenticated routes in `<ProtectedRoute><AppShell /></ProtectedRoute>`.
   • Supplies a `Placeholder` component for pages that are not yet implemented.
   • Adds the new notifications page and retains all existing placeholder routes.
   ──────────────────────────────────────────────────────────────────────── */

import { createBrowserRouter, Navigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";

/* Layouts */
import { AppShell } from "@/layouts/AppShell";
import { PublicLayout } from "@/layouts/PublicLayout";

/* Auth */
import { ProtectedRoute } from "@/modules/auth/components/ProtectedRoute";
import { LoginPage } from "@/modules/auth/pages/LoginPage";

/* Feature‑branch routers / pages */
import { DashboardRouter } from "@/modules/dashboard/DashboardRouter";
import { AnalyticsPage } from "@/modules/analytics/pages/AnalyticsPage";
import { ReportsPage } from "@/modules/reports/pages/ReportsPage";
import { GenerateReportPage } from "@/modules/reports/pages/GenerateReportPage";
import { EscalationMonitorPage } from "@/modules/escalations/pages/EscalationMonitorPage";
import { NotificationsPage } from "@/modules/notifications/pages/NotificationsPage";

/* Legacy dashboard page (kept as a fallback if needed) */
import { DashboardPage } from "@/modules/dashboard/pages/DashboardPage";
import { ComplaintListPage } from "@/modules/complaints/pages/ComplaintListPage";
import { ComplaintDetailPage } from "@/modules/complaints/pages/ComplaintDetailPage";
import { SubmitComplaintPage } from "@/modules/complaints/pages/SubmitComplaintPage";
import { PublicTrackerPage } from "@/modules/complaints/pages/PublicTrackerPage";

/* Simple placeholder component for not‑yet‑implemented screens */
const Placeholder = ({ title }: { title: string }) => (
  <div className="p-8 text-on-surface">
    <h1 className="text-display">{title}</h1>
    <p className="text-body-md mt-2 text-on-surface-variant">
      Coming soon…
    </p>
  </div>
);

/* ──────────────────────────────────────────────────────────────────────── */
export const router = createBrowserRouter([
  /* ── Public routes (no sidebar) ──────────────────────────────────────── */
  {
    element: <PublicLayout />,
    children: [
      { path: ROUTES.LOGIN,           element: <LoginPage /> },
      { path: ROUTES.REGISTER,        element: <Placeholder title="Register" /> },
      { path: ROUTES.FORGOT_PASSWORD, element: <Placeholder title="Forgot Password" /> },
      { path: ROUTES.RESET_PASSWORD,  element: <Placeholder title="Reset Password" /> },
      { path: ROUTES.SET_PASSWORD,    element: <Placeholder title="Set Password" /> },
      { path: ROUTES.TRACK_COMPLAINT, element: <PublicTrackerPage /> },
    ],
  },

  /* ── Authenticated routes (sidebar + top‑nav shell) ───────────────────── */
  {
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      /* Dashboard – delegated to its own router */
      { path: "/dashboard", element: <DashboardRouter /> },

      /* Fallback to a plain dashboard page (kept for backwards compatibility) */
      // { path: "/dashboard", element: <DashboardPage /> },

      /* Complaints */
      { path: ROUTES.COMPLAINT_LIST,   element: <ComplaintListPage /> },
      { path: ROUTES.SUBMIT_COMPLAINT, element: <SubmitComplaintPage /> },
      { path: ROUTES.COMPLAINT_DETAIL, element: <ComplaintDetailPage /> },
      { path: "/complaints/:id/review", element: <Placeholder title="Review Complaint" /> },

      /* Work Orders */
      { path: ROUTES.WORK_ORDER_LIST,   element: <Placeholder title="Work Orders" /> },
      { path: ROUTES.CREATE_WORK_ORDER, element: <Placeholder title="Create Work Order" /> },
      { path: "/work-orders/:id",       element: <Placeholder title="Work Order Detail" /> },
      { path: "/work-orders/:id/verify", element: <Placeholder title="Verify Work Order" /> },
      { path: "/work-orders/:id/proof",  element: <Placeholder title="Upload Proof" /> },
      { path: ROUTES.WORK_ORDER_BATCHES, element: <Placeholder title="Work Order Batches" /> },

      /* Analytics */
      { path: ROUTES.ANALYTICS, element: <AnalyticsPage /> },

      /* Departments */
      { path: ROUTES.DEPARTMENTS,        element: <Placeholder title="Departments" /> },
      { path: "/departments/new",        element: <Placeholder title="Create Department" /> },
      { path: "/departments/:id",        element: <Placeholder title="Department Detail" /> },

      /* Reports */
      { path: ROUTES.REPORTS,           element: <ReportsPage /> },

      /* Additional placeholders */
      { path: ROUTES.REPORT_SCHEDULES,   element: <Placeholder title="Report Schedules" /> },
      { path: ROUTES.SLA_POLICIES,      element: <Placeholder title="SLA Policies" /> },

      /* Escalations & Profile */
      { path: ROUTES.ESCALATIONS,       element: <EscalationMonitorPage /> },
      { path: ROUTES.PROFILE,           element: <Placeholder title="Profile" /> },

      /* Notifications */
      { path: ROUTES.NOTIFICATIONS,     element: <NotificationsPage /> },
    ],
  },

  /* ── Fallback routes ──────────────────────────────────────────────────── */
  { path: "/", element: <Navigate to={ROUTES.LOGIN} replace /> },
  { path: "*", element: <Placeholder title="404 — Page Not Found" /> },
]);