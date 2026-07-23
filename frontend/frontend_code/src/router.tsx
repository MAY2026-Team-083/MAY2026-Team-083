import { createBrowserRouter, Navigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";

// Layouts
import { AppShell }     from "@/layouts/AppShell";
import { PublicLayout } from "@/layouts/PublicLayout";

// Auth / protection
import { ProtectedRoute } from "@/modules/auth/components/ProtectedRoute";

// Feature‑branch dashboards & analytics
import { DashboardRouter }        from "@/modules/dashboard/DashboardRouter";
import { AnalyticsDashboardPage } from "@/modules/reports/pages/AnalyticsDashboardPage";

// Dev‑branch (already‑implemented) pages
import { ReportsPage }            from "@/modules/reports/pages/ReportsPage";
import { EscalationMonitorPage }  from "@/modules/escalations/pages/EscalationMonitorPage";
import { NotificationsPage }      from "@/modules/notifications/pages/NotificationsPage";

// Placeholder – replace with real page imports as modules are built
const Placeholder = ({ title }: { title: string }) => (
  <div className="p-8 text-on-surface">
    <h1 className="text-display">{title}</h1>
    <p className="text-body-md mt-2 text-on-surface-variant">
      Coming soon…
    </p>
  </div>
);

export const router = createBrowserRouter([
  // ── Public routes (no sidebar) ────────────────────────────────────────
  {
    element: <PublicLayout />,
    children: [
      { path: ROUTES.LOGIN,           element: <Placeholder title="Login" /> },
      { path: ROUTES.REGISTER,        element: <Placeholder title="Register" /> },
      { path: ROUTES.FORGOT_PASSWORD,element: <Placeholder title="Forgot Password" /> },
      { path: ROUTES.RESET_PASSWORD, element: <Placeholder title="Reset Password" /> },
      { path: ROUTES.SET_PASSWORD,   element: <Placeholder title="Set Password" /> },
      { path: ROUTES.TRACK_COMPLAINT,element: <Placeholder title="Track Complaint" /> },
    ],
  },

  // ── Authenticated routes (sidebar + topnav shell) ─────────────────────
  {
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      // Dashboard – keep the **sub‑router** introduced by the feature branch
      { path: "/dashboard", element: <DashboardRouter /> },

      // Static placeholder pages (unchanged)
      { path: ROUTES.COMPLAINT_LIST,      element: <Placeholder title="Complaints" /> },
      { path: ROUTES.SUBMIT_COMPLAINT,    element: <Placeholder title="Submit Complaint" /> },
      { path: "/complaints/:id",          element: <Placeholder title="Complaint Detail" /> },
      { path: "/complaints/:id/review",   element: <Placeholder title="Review Complaint" /> },

      // Work‑order section (unchanged)
      { path: ROUTES.WORK_ORDER_LIST,    element: <Placeholder title="Work Orders" /> },
      { path: ROUTES.CREATE_WORK_ORDER,  element: <Placeholder title="Create Work Order" /> },
      { path: "/work-orders/:id",         element: <Placeholder title="Work Order Detail" /> },
      { path: "/work-orders/:id/verify",  element: <Placeholder title="Verify Work Order" /> },
      { path: "/work-orders/:id/proof",   element: <Placeholder title="Upload Proof" /> },
      { path: ROUTES.WORK_ORDER_BATCHES, element: <Placeholder title="Work Order Batches" /> },

      // **Analytics – keep the new page from the feature branch**
      { path: ROUTES.ANALYTICS, element: <AnalyticsDashboardPage /> },

      // Departments (single copy)
      { path: ROUTES.DEPARTMENTS,         element: <Placeholder title="Departments" /> },
      { path: "/departments/new",         element: <Placeholder title="Create Department" /> },
      { path: "/departments/:id",         element: <Placeholder title="Department Detail" /> },

      // **Reports – keep the fully‑implemented page from dev**
      { path: ROUTES.REPORTS, element: <ReportsPage /> },

      // Additional dev‑side routes
      { path: ROUTES.REPORT_SCHEDULES, element: <Placeholder title="Report Schedules" /> },
      { path: ROUTES.SLA_POLICIES,     element: <Placeholder title="SLA Policies" /> },
      { path: ROUTES.ESCALATIONS,      element: <EscalationMonitorPage /> },
      { path: ROUTES.PROFILE,          element: <Placeholder title="Profile" /> },
      { path: ROUTES.NOTIFICATIONS,    element: <NotificationsPage /> },
    ],
  },

  // ── Fallbacks ────────────────────────────────────────────────────────
  { path: "/", element: <Navigate to={ROUTES.LOGIN} replace /> },
  { path: "*", element: <Placeholder title="404 — Page Not Found" /> },
]);