import type { ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import { type UserRole } from "@/types/enums";
import { ForbiddenPage } from "@/pages/ErrorPages";

interface RoleGuardProps {
  allow: UserRole[];
  children: ReactNode;
}

/** Wraps a route so it is ONLY accessible to authorized user roles */
export function RoleGuard({ allow, children }: RoleGuardProps) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user || !allow.includes(user.role)) {
    return <ForbiddenPage />;
  }

  return <>{children}</>;
}
