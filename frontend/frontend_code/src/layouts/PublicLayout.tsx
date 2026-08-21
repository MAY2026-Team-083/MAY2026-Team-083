import { Outlet } from "react-router-dom";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

/** Centered card layout — used for Login, Register, Forgot/Reset Password pages */
export function PublicLayout() {
  return (
    <div className="min-h-screen bg-background text-on-background relative overflow-x-hidden flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 transition-colors duration-300 selection:bg-primary/20 selection:text-primary">
      {/* Background Decorative Mesh & Glows */}
      <div
        aria-hidden="true"
        className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/10 dark:bg-blue-500/15 rounded-full blur-3xl pointer-events-none animate-pulse"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-40 -right-40 w-96 h-96 bg-indigo-600/10 dark:bg-indigo-500/15 rounded-full blur-3xl pointer-events-none"
      />
      <div
        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(circle, #3b82f6 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Floating Theme Toggle in Top Corner */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-50">
        <div className="bg-surface/80 dark:bg-slate-900/80 backdrop-blur-md border border-outline-variant/50 rounded-full p-1 shadow-md">
          <ThemeToggle />
        </div>
      </div>

      {/* Main Form Route Outlet */}
      <main className="w-full max-w-4xl relative z-10 my-auto">
        <Outlet />
      </main>

      {/* System Footer Bar */}
      <footer className="relative z-10 mt-6 text-center text-xs text-on-surface-variant/70 font-medium">
        <p>© 2026 CivicSaathi. National Municipal Technology Framework v2.4</p>
      </footer>
    </div>
  );
}
