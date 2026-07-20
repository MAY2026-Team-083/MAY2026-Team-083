import { Outlet } from "react-router-dom";

/** Centered card layout — used for Login, Register, Forgot/Reset Password pages (no sidebar) */
export function PublicLayout() {
  return (
    <div className="min-h-screen bg-surface-container-low flex items-center justify-center p-4">
      <Outlet />
    </div>
  );
}
