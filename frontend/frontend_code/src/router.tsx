import { createBrowserRouter, Navigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";

// ── Layouts ────────────────────────────────────────────────────────
import { AppShell } from "@/layouts/AppShell";
import { PublicLayout } from "@/layouts/PublicLayout";

// ── Auth pages (kept for future use) ───────────────────────────────
import { LoginPage } from "@/modules/auth/pages/LoginPage";
import { RegisterPage } from "@/modules/auth/pages/RegisterPage";
import { ForgotPasswordPage } from "@/modules/auth/pages/ForgotPasswordPage";
import { ResetPasswordPage } from "@/modules/auth/pages/ResetPasswordPage";
import { FirstLoginPasswordPage } from "@/modules/auth/pages/FirstLoginPasswordPage";

// ── Route protection ───────────────────────────────────────────────
import { ProtectedRoute } from "@/modules/auth/components/ProtectedRoute";

// ── Feature‑branch modules ────────────────────────────────────────
import {
  CreateEditDepartmentPage,
  DepartmentDetailPage,
  DepartmentListPage,
} from "@/modules/departments";

import { DashboardRouter } from "@/modules/dashboard/DashboardRouter";

import { WorkOrderListPage } from "@/modules/work-orders/pages/WorkOrderListPage";
import { WorkOrderDetailPage } from "@/modules/work-orders/pages/WorkOrderDetailPage";
import { CreateWorkOrderPage } from "@/modules/work-orders/pages/CreateWorkOrderPage";
import { UploadProofPage } from "@/modules/work-orders/pages/UploadProofPage";
import { VerifyWorkOrderPage } from "@/modules/work-orders/pages/VerifyWorkOrderPage";

// ── Dev‑branch (already implemented) pages ────────────────────────
import { AnalyticsPage } from "@/modules/analytics/pages/AnalyticsPage";
import { ReportsPage } from "@/modules/reports/pages/ReportsPage";
import { EscalationMonitorPage } from "@/modules/escalations/pages/EscalationMonitorPage";
import { NotificationsPage } from "@/modules/notifications/pages/NotificationsPage";
import { SLAPolicyPage } from "@/modules/escalations/SLAPolicyPage";

// ── Simple placeholder component for unfinished routes ───────────
const Placeholder = ({ title }: { title: string }) => (
  <div className="p-8 text-on-surface">
    <h1 className="text-display">{title}</h1>
    <p className="text-body-md mt-2 text-on-surface-variant">
      Coming soon…
    </p>
  </div>
);

export const router = createBrowserRouter([
  // ── Public (unauthenticated) routes ───────────────────────────────
  {
    element: <PublicLayout />,
    children: [
      { path: ROUTES.LOGIN, element: <LoginPage /> },
      { path: ROUTES.REGISTER, element: <RegisterPage /> },
      { path: ROUTES.FORGOT_PASSWORD, element: <ForgotPasswordPage /> },
      { path: ROUTES.RESET_PASSWORD, element: <ResetPasswordPage /> },
      { path: ROUTES.SET_PASSWORD, element: <FirstLoginPasswordPage /> },

      // Example public placeholder (track complaint) – keep if needed
      {
        path: ROUTES.TRACK_COMPLAINT,
        element: <Placeholder title="Track Complaint" />,
      },
    ],
  },

  // ── Authenticated (protected) routes ────────────────────────────
  {
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      // ----- Dashboard & analytics -------------------------------------------------
      { path: "/dashboard", element: <DashboardRouter /> }, // feature router
      { path: ROUTES.ANALYTICS, element: <AnalyticsPage /> },

      // ----- Departments ------------------------------------------------------------
      { path: ROUTES.DEPARTMENTS, element: <DepartmentListPage /> },
      { path: ROUTES.CREATE_DEPARTMENT, element: <CreateEditDepartmentPage /> },
      { path: ROUTES.DEPARTMENT_DETAIL, element: <DepartmentDetailPage /> },

      // ----- Work‑order module (real pages) -----------------------------------------
      { path: ROUTES.WORK_ORDER_LIST, element: <WorkOrderListPage /> },
      { path: ROUTES.CREATE_WORK_ORDER, element: <CreateWorkOrderPage /> },
      { path: "/work-orders/:id", element: <WorkOrderDetailPage /> },
      { path: "/work-orders/:id/verify", element: <VerifyWorkOrderPage /> },
      { path: "/work-orders/:id/proof", element: <UploadProofPage /> },
      { path: ROUTES.WORK_ORDER_BATCHES, element: <Placeholder title="Work Order Batches" /> },

      // ----- Complaints (placeholders – not yet built) ------------------------------
      { path: ROUTES.COMPLAINT_LIST, element: <Placeholder title="Complaints" /> },
      { path: ROUTES.SUBMIT_COMPLAINT, element: <Placeholder title="Submit Complaint" /> },
      { path: "/complaints/:id", element: <Placeholder title="Complaint Detail" /> },
      { path: "/complaints/:id/review", element: <Placeholder title="Review Complaint" /> },

      // ----- Reports & schedules ----------------------------------------------------
      { path: ROUTES.REPORTS, element: <ReportsPage /> },
      { path: ROUTES.REPORT_SCHEDULES, element: <Placeholder title="Report Schedules" /> },

      // ----- Escalations, SLA policies & notifications -------------------------------
      { path: ROUTES.ESCALATIONS, element: <EscalationMonitorPage /> },
      { path: ROUTES.SLA_POLICIES, element: <SLAPolicyPage /> },

      // ----- Misc placeholders -------------------------------------------------------
      { path: ROUTES.PROFILE, element: <Placeholder title="Profile" /> },
      { path: ROUTES.NOTIFICATIONS, element: <NotificationsPage /> },
    ],
  },

  // ── Fallbacks ────────────────────────────────────────────────────────
  { path: "/", element: <Navigate to={ROUTES.LOGIN} replace /> },
  { path: "*", element: <Placeholder title="404 — Page Not Found" /> },
]);