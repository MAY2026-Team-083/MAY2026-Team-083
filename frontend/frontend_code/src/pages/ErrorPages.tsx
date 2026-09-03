/**
 * System Status / Error Pages
 * Shows the 404 and 403 error page variants side by side (for internal review).
 * Also exports standalone NotFoundPage and ForbiddenPage for use in the router.
 */

import { useNavigate, useLocation, Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { ROUTES } from "@/config/routes";

// ── 404 Page ──────────────────────────────────────────────────────────────────

export function NotFoundPage() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="min-h-screen bg-[#f0f2f8] flex flex-col">
      {/* Minimal nav */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <span className="text-blue-600 font-black text-lg">CivicSaathi</span>
        <div className="flex items-center gap-4">
          {/* TODO: Connect search system help */}
          <div className="relative hidden sm:block">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[18px]">search</span>
            <input
              type="text"
              placeholder="Search system help..."
              className="pl-9 pr-4 h-9 w-56 rounded-full border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <span className="material-symbols-outlined text-gray-400 text-[22px]">notifications</span>
          <span className="material-symbols-outlined text-gray-400 text-[22px]">dark_mode</span>
          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
            <span className="material-symbols-outlined text-blue-600 text-[18px]">person</span>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 p-6 sm:p-10">
        <h1 className="text-3xl font-black text-gray-900 mb-1">System Status</h1>
        <p className="text-sm text-gray-500 mb-8">
          Reviewing error response variants for the CivicSaathi administrative portal.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 404 Card */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 flex flex-col items-center text-center">
            {/* Illustration */}
            <div className="relative mb-6">
              <div className="w-28 h-28 rounded-full border-[3px] border-blue-500 flex items-center justify-center bg-white shadow-md">
                <span className="material-symbols-outlined text-blue-500 text-[52px]">location_off</span>
              </div>
              <div className="absolute -top-1 -right-2 w-8 h-8 rounded-lg bg-white border border-gray-200 shadow-sm flex items-center justify-center">
                <span className="material-symbols-outlined text-gray-400 text-[16px]">broken_image</span>
              </div>
            </div>

            {/* Error code */}
            <div className="relative mb-2">
              <span className="text-[80px] font-black text-gray-200 leading-none select-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
                404
              </span>
              <h2 className="relative text-2xl font-extrabold text-gray-900 z-10">Page Not Found</h2>
            </div>

            <p className="text-sm text-gray-500 mb-6 max-w-xs leading-relaxed">
              The requested city resource or governance dashboard could not be
              located. It may have been moved or the URL might be incorrect.
            </p>

            <div className="flex flex-wrap gap-3 justify-center mb-6">
              <button
                type="button"
                onClick={() => navigate(ROUTES.CITIZEN_DASHBOARD)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">grid_view</span>
                Go to Dashboard
              </button>
              <button
                type="button"
                onClick={() => navigate(0)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-bold transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">refresh</span>
                Try Again
              </button>
            </div>

            {/* Technical Details card */}
            <div className="w-full rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-left">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-2">
                Technical Details
              </p>
              <code className="text-xs text-gray-600 space-y-1 block font-mono">
                <span className="block">Path: {location.pathname || "/admin/reports/legacy-v1/archive-092"}</span>
                <span className="block">Status: ERR_RESOURCE_NOT_FOUND</span>
                <span className="block">RequestID: CIV-8829-XJ</span>
              </code>
            </div>
          </div>

          {/* 403 Card */}
          <ForbiddenCard />
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span className="font-black text-gray-800">CivicSaathi</span>
          <span className="text-gray-300">|</span>
          <span>City Governance Infrastructure</span>
        </div>
        <div className="flex items-center gap-4 text-xs text-gray-500">
          <Link to="/terms" className="hover:text-blue-600 transition-colors">Terms of Service</Link>
          <Link to="/track" className="hover:text-blue-600 transition-colors">Track Grievance</Link>
          <Link to="/privacy" className="hover:text-blue-600 transition-colors">Privacy Policy</Link>
        </div>
      </footer>
    </div>
  );
}

// ── 403 Sub-card (shared between standalone and system status page) ────────────

function ForbiddenCard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const roleName = user?.role
    ? user.role.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
    : "Citizen";

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 flex flex-col items-center text-center">
      {/* Illustration */}
      <div className="w-28 h-28 rounded-full border-[3px] border-red-500 flex items-center justify-center bg-white shadow-md mb-6">
        <span className="material-symbols-outlined text-red-500 text-[52px]">lock</span>
      </div>

      {/* Error code */}
      <div className="relative mb-1">
        <span className="text-[80px] font-black text-red-100 leading-none select-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          403
        </span>
        <h2 className="relative text-2xl font-extrabold text-gray-900 z-10">Access Denied</h2>
      </div>

      {/* Logged in as badge */}
      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-gray-200 bg-gray-50 mb-4">
        <span className="w-2 h-2 rounded-full bg-green-500" />
        <span className="text-xs font-semibold text-gray-600">Logged in as: {roleName}</span>
      </div>

      <p className="text-sm text-gray-500 mb-6 max-w-xs leading-relaxed">
        Your account credentials do not have the required administrative
        clearance to view this internal governance report.
      </p>

      <div className="flex flex-wrap gap-3 justify-center mb-6">
        <button
          type="button"
          onClick={() => navigate(ROUTES.CITIZEN_DASHBOARD)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">grid_view</span>
          Go to Dashboard
        </button>
        <button
          type="button"
          onClick={() => toast.info("Access request submitted to system administrator.")}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-gray-300 hover:bg-gray-50 text-gray-700 text-sm font-bold transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">admin_panel_settings</span>
          Request Access
        </button>
      </div>

      {/* Bottom detail cards */}
      <div className="w-full grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-left">
          <div className="flex items-center gap-1.5 mb-2">
            <span className="material-symbols-outlined text-red-500 text-[14px]">security</span>
            <p className="text-xs font-extrabold text-red-600">Policy Enforcement</p>
          </div>
          <p className="text-xs text-gray-500 font-mono">IAM Rule:<br />RestrictedInternalData_v2</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-left">
          <div className="flex items-center gap-1.5 mb-2">
            <span className="material-symbols-outlined text-gray-400 text-[14px]">key</span>
            <p className="text-xs font-bold text-gray-600">Token Status</p>
          </div>
          <p className="text-xs text-gray-500">Verified (Scoped)</p>
        </div>
      </div>
    </div>
  );
}

// ── Standalone 403 page ──────────────────────────────────────────────────────

export function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-[#f0f2f8] flex flex-col">
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <span className="text-blue-600 font-black text-lg">CivicSaathi</span>
      </header>
      <main className="flex-1 p-6 sm:p-10 flex items-center justify-center">
        <div className="w-full max-w-md">
          <ForbiddenCard />
        </div>
      </main>
    </div>
  );
}
