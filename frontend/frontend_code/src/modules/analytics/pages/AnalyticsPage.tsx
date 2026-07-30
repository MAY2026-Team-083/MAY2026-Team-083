// ─────────────────────────────────────────────────────────────────────────────
// AnalyticsPage — Enterprise Municipal Business Intelligence Platform
// Full Power BI / Grafana style dashboard powered by MSW APIs and React Query.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ROUTES } from "@/config/routes";

// Hooks
import { useAnalyticsFilters } from "../hooks/useAnalyticsFilters";

// Components
import { AnalyticsFilterPanel } from "../components/AnalyticsFilterPanel";
import { AutoRefreshControl, ExportMenu } from "../components/DashboardControls";
import { DashboardBuilder } from "../components/DashboardBuilder";
import { ReportBuilderDrawer } from "../components/ReportBuilderDrawer";

export function AnalyticsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [reportDrawerOpen, setReportDrawerOpen] = useState(false);
  const pageTopRef = useRef<HTMLDivElement>(null);

  // ── Filter state ────────────────────────────────────────────────────────────
  const { filters, setFilters, resetFilters, hasActiveFilters } = useAnalyticsFilters();

  // ── Refresh all queries ─────────────────────────────────────────────────────
  const handleRefresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["analytics"] });
    setLastUpdated(new Date());
  }, [queryClient]);

  // ── Universal drill-down handler for all widgets ────────────────────────────
  const handleDrillDown = useCallback(
    (type: string, payload: unknown) => {
      if (type === "category" && typeof payload === "string") {
        toast.info(`Drilling into Category: ${payload}`);
        setFilters({ category: payload.toUpperCase().replace(/ /g, "_") });
        pageTopRef.current?.scrollIntoView({ behavior: "smooth" });
      } else if (type === "department" && typeof payload === "object" && payload !== null) {
        const p = payload as { id: number; name: string };
        toast.info(`Navigating to Department: ${p.name}`);
        navigate(ROUTES.DEPARTMENTS);
      } else if (type === "ward" && typeof payload === "object" && payload !== null) {
        const p = payload as { id: number; name: string };
        toast.info(`Filtering for Ward: ${p.name}`);
        setFilters({ ward: p.id.toString() });
      } else if (type === "project") {
        toast.info(`Viewing Project #${payload}`);
        navigate(ROUTES.PROJECTS);
      } else if (type === "kpi" && typeof payload === "object" && payload !== null) {
        const m = payload as { label: string; drillDownRoute?: string };
        if (m.drillDownRoute) navigate(m.drillDownRoute);
      }
    },
    [navigate, setFilters]
  );

  // ── Module quick-link nav items ─────────────────────────────────────────────
  const moduleLinks = [
    { to: ROUTES.REPORTS,          icon: "description",    label: "System Reports",    color: "text-blue-400"   },
    { to: ROUTES.REPORT_SCHEDULES, icon: "event_repeat",   label: "Scheduled Reports", color: "text-indigo-400" },
    { to: ROUTES.DEPARTMENTS,      icon: "corporate_fare", label: "Dept. Analytics",   color: "text-emerald-400"},
    { to: ROUTES.SLA_POLICIES,     icon: "policy",         label: "SLA Policies",      color: "text-amber-400"  },
    { to: ROUTES.ESCALATIONS,      icon: "warning",        label: "Escalations",       color: "text-red-400"    },
  ];

  return (
    <div ref={pageTopRef} className="space-y-6 pb-16 font-sans text-on-surface">
      {/* ── 1. Enterprise Breadcrumbs & Page Header ───────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-on-surface-variant font-medium mb-1">
            <Link to="/dashboard" className="hover:text-on-surface">Dashboard</Link>
            <span>/</span>
            <span className="text-on-surface font-bold">BI Platform</span>
          </nav>

          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl sm:text-4xl font-black text-on-surface tracking-tight">
              Municipal BI Command Center
            </h1>
            <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[11px] font-black tracking-wider uppercase flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Feed
            </span>
            {hasActiveFilters && (
              <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30 text-[11px] font-black tracking-wider uppercase">
                Filtered View
              </span>
            )}
          </div>
          <p className="text-sm text-on-surface-variant mt-1 font-medium max-w-2xl">
            City-wide operations intelligence platform — monitoring grievance trends, SLA compliance, department performance, vendor leaderboards, and AI governance predictions.
          </p>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setReportDrawerOpen(true)}
            className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-md transition-colors"
          >
            <span className="material-symbols-outlined text-[17px]">summarize</span>
            Report Builder
          </button>
          <AutoRefreshControl onRefresh={handleRefresh} lastUpdated={lastUpdated} />
          <ExportMenu />
        </div>
      </div>

      {/* ── 2. Analyst Module Quick-Links ──────────────────────────────────── */}
      <nav
        aria-label="Analyst modules"
        className="bg-surface rounded-3xl border border-outline-variant/60 p-4 shadow-sm flex flex-wrap items-center gap-2"
      >
        <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest px-2 shrink-0">
          Analyst Modules:
        </span>
        {moduleLinks.map((m) => (
          <Link
            key={m.to}
            to={m.to}
            className="px-3.5 py-2 rounded-xl border border-outline-variant/60 text-on-surface hover:bg-surface-container-low text-xs font-bold transition-all flex items-center gap-1.5"
          >
            <span className={`material-symbols-outlined text-[17px] ${m.color}`}>{m.icon}</span>
            {m.label}
          </Link>
        ))}
      </nav>

      {/* ── 3. Global Filter Panel ─────────────────────────────────────────── */}
      <AnalyticsFilterPanel
        filters={filters}
        onChange={setFilters}
        onReset={resetFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {/* ── 4. Dashboard Builder & Tabbed Grid ────────────────────────────── */}
      <DashboardBuilder filters={filters} onDrillDown={handleDrillDown} />

      {/* ── 5. Report Builder Drawer Modal ─────────────────────────────────── */}
      <ReportBuilderDrawer
        open={reportDrawerOpen}
        onClose={() => setReportDrawerOpen(false)}
      />

      {/* ── 6. Platform Footer ────────────────────────────────────────────── */}
      <p className="text-center text-[10px] text-on-surface-variant font-medium pt-4 border-t border-outline-variant/20">
        CivicSaathi BI Platform v2.4 · Powered by BBMP / BWSSB / BESCOM Municipal Feeds · {new Date().getFullYear()}
      </p>
    </div>
  );
}

export default AnalyticsPage;
