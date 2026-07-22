import { createBrowserRouter, Navigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";

// Layouts
import { AppShell }     from "@/layouts/AppShell";
import { PublicLayout } from "@/layouts/PublicLayout";

// Auth pages
import { LoginPage }               from "@/modules/auth/pages/LoginPage";
import { RegisterPage }            from "@/modules/auth/pages/RegisterPage";
import { ForgotPasswordPage }      from "@/modules/auth/pages/ForgotPasswordPage";
import { ResetPasswordPage }       from "@/modules/auth/pages/ResetPasswordPage";
import { FirstLoginPasswordPage }  from "@/modules/auth/pages/FirstLoginPasswordPage";
import { ProtectedRoute }          from "@/modules/auth/components/ProtectedRoute";
import { WorkOrderListPage }       from "@/modules/work-orders/pages/WorkOrderListPage";
import { WorkOrderDetailPage }     from "@/modules/work-orders/pages/WorkOrderDetailPage";
import { CreateWorkOrderPage }     from "@/modules/work-orders/pages/CreateWorkOrderPage";
import { UploadProofPage }         from "@/modules/work-orders/pages/UploadProofPage";
import { VerifyWorkOrderPage }     from "@/modules/work-orders/pages/VerifyWorkOrderPage";

// Placeholder — replace with real page imports as modules are built
const Placeholder = ({ title }: { title: string }) => (
  <div className="p-8 text-on-surface"><h1 className="text-display">{title}</h1><p className="text-body-md mt-2 text-on-surface-variant">Coming soon…</p></div>
);

export const router = createBrowserRouter([
  // ── Public routes (no sidebar) ────────────────────────────────────────
  {
    element: <PublicLayout />,
    children: [
      { path: ROUTES.LOGIN,           element: <LoginPage /> },
      { path: ROUTES.REGISTER,        element: <RegisterPage /> },
      { path: ROUTES.FORGOT_PASSWORD, element: <ForgotPasswordPage /> },
      { path: ROUTES.RESET_PASSWORD,  element: <ResetPasswordPage /> },
      { path: ROUTES.SET_PASSWORD,    element: <FirstLoginPasswordPage /> },
      { path: ROUTES.TRACK_COMPLAINT, element: <Placeholder title="Track Complaint" /> },
    ],
  },

  // ── Authenticated routes (sidebar + topnav shell) ─────────────────────
  {
    element: <ProtectedRoute><AppShell /></ProtectedRoute>,
    children: [
      { path: "/dashboard",               element: <Placeholder title="Dashboard" /> },
      { path: ROUTES.COMPLAINT_LIST,      element: <Placeholder title="Complaints" /> },
      { path: ROUTES.SUBMIT_COMPLAINT,    element: <Placeholder title="Submit Complaint" /> },
      { path: "/complaints/:id",          element: <Placeholder title="Complaint Detail" /> },
      { path: "/complaints/:id/review",   element: <Placeholder title="Review Complaint" /> },
      { path: ROUTES.WORK_ORDER_LIST,     element: <WorkOrderListPage /> },
      { path: ROUTES.CREATE_WORK_ORDER,   element: <CreateWorkOrderPage /> },
      { path: "/work-orders/:id",         element: <WorkOrderDetailPage /> },
      { path: "/work-orders/:id/verify",  element: <VerifyWorkOrderPage /> },
      { path: "/work-orders/:id/proof",   element: <UploadProofPage /> },
      { path: ROUTES.WORK_ORDER_BATCHES,  element: <Placeholder title="Work Order Batches" /> },
      { path: ROUTES.ANALYTICS,           element: <Placeholder title="Analytics Dashboard" /> },
      { path: ROUTES.DEPARTMENTS,         element: <Placeholder title="Departments" /> },
      { path: "/departments/new",         element: <Placeholder title="Create Department" /> },
      { path: "/departments/:id",         element: <Placeholder title="Department Detail" /> },
      { path: ROUTES.REPORTS,             element: <Placeholder title="Reports" /> },
      { path: ROUTES.REPORT_SCHEDULES,    element: <Placeholder title="Report Schedules" /> },
      { path: ROUTES.SLA_POLICIES,        element: <Placeholder title="SLA Policies" /> },
      { path: ROUTES.ESCALATIONS,         element: <Placeholder title="Escalations" /> },
      { path: ROUTES.PROFILE,             element: <Placeholder title="Profile" /> },
      { path: "/notifications",           element: <Placeholder title="Notifications" /> },
    ],
  },

  // ── Fallbacks ────────────────────────────────────────────────────────
  { path: "/", element: <Navigate to={ROUTES.LOGIN} replace /> },
  { path: "*", element: <Placeholder title="404 — Page Not Found" /> },
]);
