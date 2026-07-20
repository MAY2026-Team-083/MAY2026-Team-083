import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { type UserRole } from "@/types/enums";
import { ROUTES } from "@/config/routes";

interface RoleGuardProps {
  allow:    UserRole[];
  children: ReactNode;
}

/** Wraps a route that should only be accessible to specific roles */
export function RoleGuard({ allow, children }: RoleGuardProps) {
  const { user } = useAuth();
  if (!user || !allow.includes(user.role)) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }
  return <>{children}</>;
}
