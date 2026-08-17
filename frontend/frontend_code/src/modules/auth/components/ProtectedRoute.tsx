import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ROUTES } from "@/config/routes";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }
  if (user?.mustChangePassword && location.pathname !== ROUTES.SET_PASSWORD) {
    return <Navigate to={ROUTES.SET_PASSWORD} replace />;
  }
  return <>{children}</>;
}
