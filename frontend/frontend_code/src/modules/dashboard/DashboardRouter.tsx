import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ROUTES } from "@/config/routes";
import { UserRole } from "@/types/enums";
import { CitizenDashboardPage } from "@/modules/complaints/pages/CitizenDashboardPage";
import { OfficerDashboardPage } from "@/modules/work-orders/pages/OfficerDashboardPage";
import { ExecProviderDashboardPage } from "@/modules/work-orders/pages/ExecProviderDashboardPage";

/**
 * "/dashboard" is shared across roles (see NAV_CONFIG) — this picks the right
 * role-specific dashboard page. Government Analyst has no dashboard of its own;
 * its nav starts at Analytics, so redirect there.
 */
export function DashboardRouter() {
  const { user } = useAuth();
  if (!user) return null;

  switch (user.role) {
    case UserRole.CITIZEN:
      return <CitizenDashboardPage />;
    case UserRole.DEPARTMENT_OFFICER:
      return <OfficerDashboardPage />;
    case UserRole.EXECUTION_PROVIDER:
      return <ExecProviderDashboardPage />;
    case UserRole.GOVERNMENT_ANALYST:
    case UserRole.ADMIN:
      return <Navigate to={ROUTES.ANALYTICS} replace />;
  }
}
