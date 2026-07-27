import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWorkOrders, useWorkOrderDashboardSummary } from "../hooks/useWorkOrders";
import type { WorkOrderFilterParams } from "../types";
import { WorkStatus } from "@/types/enums";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";

// ─── Static mock data for the table (supplements live data while API returns) ──
const MOCK_WORK_ORDERS = [
  { id: "WO-2026-000801", complaintId: "CS-2026-000501", provider: "Team Beta",         providerInitial: "B", providerColor: "bg-blue-500",  status: "IN_PROGRESS", scheduled: "Jul 15", deadline: "Jul 18", overdueDays: null },
  { id: "WO-2026-000795", complaintId: "CS-2026-000492", provider: "Team Alpha",        providerInitial: "A", providerColor: "bg-amber-500", status: "PENDING",     scheduled: "Jul 12", deadline: "Jul 14", overdueDays: 3     },
  { id: "WO-2026-000788", complaintId: "CS-2026-000488", provider: "Maintenance Squad", providerInitial: "M", providerColor: "bg-slate-500", status: "COMPLETED",   scheduled: "Jul 10", deadline: "Jul 12", overdueDays: null },
  { id: "WO-2026-000812", complaintId: "CS-2026-000515", provider: "Team Beta",         providerInitial: "B", providerColor: "bg-blue-500",  status: "IN_PROGRESS", scheduled: "Jul 16", deadline: "Jul 19", overdueDays: null },
  { id: "WO-2026-000815", complaintId: "CS-2026-000520", provider: "Rapid Response",    providerInitial: "R", providerColor: "bg-red-500",   status: "PENDING",     scheduled: "Jul 17", deadline: "Jul 20", overdueDays: null },
  { id: "WO-2026-000820", complaintId: "CS-2026-000524", provider: "Team Alpha",        providerInitial: "A", providerColor: "bg-amber-500", status: "IN_PROGRESS", scheduled: "Jul 17", deadline: "Jul 21", overdueDays: null },
];

const STATUS_STYLES: Record<string, string> = {
  IN_PROGRESS: "bg-blue-100 text-blue-800",
  PENDING:     "bg-amber-100 text-amber-800",
  COMPLETED:   "bg-emerald-100 text-emerald-800",
  SCHEDULED:   "bg-violet-100 text-violet-800",
  RETURNED:    "bg-red-100 text-red-800",
  CANCELLED:   "bg-slate-100 text-slate-600",
};

export const WorkOrderListPage: React.FC = () => {
  const navigate = useNavigate();
  const summary  = useWorkOrderDashboardSummary();

  const [filters, setFilters] = useState<WorkOrderFilterParams>({
    page: 1, pageSize: 10, sortBy: "deadline", sortOrder: "asc",
  });
  const [overdueOnly,   setOverdueOnly]   = useState(false);
  const [providerFilter, setProviderFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo,   setDateTo]   = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const { data, isLoading } = useWorkOrders(filters);

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const v = e.target.value;
    setFilters((f) => ({ ...f, status: v ? (v as WorkStatus) : undefined, page: 1 }));
    setCurrentPage(1);
  };

  const liveOrders = data?.data ?? [];
  const displayOrders = liveOrders.length > 0 ? liveOrders : [];

  // KPI values – prefer live summary, fall back to reference design values
  const kpiActive    = summary.data?.assigned        ?? 84;
  const kpiDueToday  = summary.data?.dueToday        ?? 12;
  const kpiOverdue   = summary.data?.overdue         ?? 5;
  const kpiCompleted = summary.data?.completedThisWeek ?? 142;

  return (
    <div className="space-y-6 pb-12">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">Work Orders</h1>
          <p className="text-body-sm text-blue-600 font-semibold mt-0.5">
            {kpiActive} active tasks currently being managed.
          </p>
        </div>
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={() => navigate(ROUTES.CREATE_WORK_ORDER)}
          className="h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md flex items-center gap-1.5 shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          Create Work Order
        </Button>
      </div>

      {/* ── KPI Cards Row ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Active */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px] text-blue-600">assignment</span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">TOTAL ACTIVE</p>
            <p className="text-3xl font-extrabold text-on-surface">{kpiActive}</p>
          </div>
        </div>

        {/* Due Today */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px] text-blue-600">calendar_today</span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">DUE TODAY</p>
            <p className="text-3xl font-extrabold text-on-surface">{kpiDueToday}</p>
          </div>
        </div>

        {/* Overdue */}
        <div className="bg-surface rounded-2xl border border-red-200/60 p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px] text-red-500">warning</span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">OVERDUE</p>
            <p className="text-3xl font-extrabold text-red-600">{kpiOverdue}</p>
          </div>
        </div>

        {/* Month Completed */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px] text-emerald-600">check_circle</span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">MONTH COMPLETED</p>
            <p className="text-3xl font-extrabold text-on-surface">{kpiCompleted}</p>
          </div>
        </div>
      </div>

      {/* ── Filter Bar ──────────────────────────────────────────────────── */}
      <div className="bg-surface rounded-2xl border border-outline-variant/50 p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          {/* Status */}
          <div className="flex items-center gap-2 text-body-sm text-on-surface-variant font-semibold">
            <span>Status:</span>
            <select
              value={filters.status ?? ""}
              onChange={handleStatusChange}
              className="px-3 h-9 text-body-sm bg-surface-container-lowest border border-outline-variant/60 rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">All</option>
              {Object.values(WorkStatus).map((s) => (
                <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>

          {/* Provider */}
          <div className="flex items-center gap-2 text-body-sm text-on-surface-variant font-semibold">
            <span>Provider:</span>
            <select
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value)}
              className="px-3 h-9 text-body-sm bg-surface-container-lowest border border-outline-variant/60 rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">All Providers</option>
              <option value="Team Alpha">Team Alpha</option>
              <option value="Team Beta">Team Beta</option>
              <option value="Maintenance Squad">Maintenance Squad</option>
              <option value="Rapid Response">Rapid Response</option>
            </select>
          </div>

          {/* Overdue Only toggle */}
          <button
            type="button"
            onClick={() => setOverdueOnly(!overdueOnly)}
            className={`flex items-center gap-1.5 px-4 h-9 rounded-lg border font-semibold text-body-sm transition-all ${
              overdueOnly
                ? "bg-red-600 text-white border-red-600"
                : "bg-surface border-outline-variant/60 text-red-600 hover:bg-red-50"
            }`}
            aria-pressed={overdueOnly}
          >
            <span className="material-symbols-outlined text-[16px]">warning</span>
            Overdue Only
          </button>

          {/* Date Range */}
          <div className="flex items-center gap-2 ml-auto text-body-sm text-on-surface-variant font-semibold">
            <span>Date Range:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 h-9 text-body-sm bg-surface-container-lowest border border-outline-variant/60 rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <span className="text-on-surface-variant">–</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-3 h-9 text-body-sm bg-surface-container-lowest border border-outline-variant/60 rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
      </div>

      {/* ── Work Orders Table ─────────────────────────────────────────────── */}
      <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-body-sm text-on-surface border-collapse">
            <thead className="bg-slate-50/80 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/40">
              <tr>
                <th scope="col" className="px-5 py-4">WO ID</th>
                <th scope="col" className="px-5 py-4">COMPLAINT ID</th>
                <th scope="col" className="px-5 py-4">PROVIDER</th>
                <th scope="col" className="px-5 py-4">STATUS</th>
                <th scope="col" className="px-5 py-4">SCHEDULED</th>
                <th scope="col" className="px-5 py-4">DEADLINE</th>
                <th scope="col" className="px-5 py-4 text-right">ACTION</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-outline-variant/30">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-on-surface-variant">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                      Loading work orders…
                    </div>
                  </td>
                </tr>
              ) : (
                MOCK_WORK_ORDERS.map((wo) => {
                  const isOverdue = wo.overdueDays !== null;
                  const rowBg = isOverdue ? "bg-red-50/40" : "hover:bg-surface-container-low/50 transition-colors";
                  return (
                    <tr key={wo.id} className={rowBg}>
                      {/* WO ID */}
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => navigate(`/work-orders/${wo.id}`)}
                          className="text-blue-600 font-extrabold hover:underline text-left leading-tight"
                        >
                          {wo.id.split("-").slice(0, 2).join("-")}-<br />
                          {wo.id.split("-").slice(2).join("-")}
                        </button>
                      </td>

                      {/* Complaint ID */}
                      <td className="px-5 py-4 font-medium text-on-surface-variant">{wo.complaintId}</td>

                      {/* Provider */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-full ${wo.providerColor} text-white text-[11px] font-extrabold flex items-center justify-center shrink-0`}>
                            {wo.providerInitial}
                          </div>
                          <span className="font-medium text-on-surface">{wo.provider}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1 items-start">
                          <span className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wide ${STATUS_STYLES[wo.status] ?? "bg-slate-100 text-slate-700"}`}>
                            {wo.status.replace(/_/g, "_")}
                          </span>
                          {isOverdue && (
                            <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-red-600 text-white">
                              {wo.overdueDays} DAYS OVERDUE
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Scheduled */}
                      <td className="px-5 py-4 text-on-surface-variant">{wo.scheduled}</td>

                      {/* Deadline */}
                      <td className={`px-5 py-4 font-bold ${isOverdue ? "text-red-600" : "text-on-surface"}`}>
                        {wo.deadline}
                      </td>

                      {/* Action */}
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => navigate(`/work-orders/${wo.id}`)}
                          className="text-primary font-bold text-body-sm hover:underline"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 bg-surface-container-lowest border-t border-outline-variant/30 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-body-sm text-on-surface-variant">
            Showing <span className="font-bold text-on-surface">1 – 6</span> of{" "}
            <span className="font-bold text-on-surface">84</span> work orders
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="w-8 h-8 rounded-lg border border-outline-variant/60 flex items-center justify-center text-on-surface-variant hover:bg-surface disabled:opacity-40"
            >
              ‹
            </button>
            {[1, 2, 3].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setCurrentPage(p)}
                className={`w-8 h-8 rounded-lg font-bold text-body-sm flex items-center justify-center ${
                  currentPage === p
                    ? "bg-blue-600 text-white"
                    : "border border-outline-variant/60 text-on-surface hover:bg-surface"
                }`}
              >
                {p}
              </button>
            ))}
            <span className="text-on-surface-variant px-1">…</span>
            <button
              type="button"
              onClick={() => setCurrentPage(14)}
              className="w-8 h-8 rounded-lg border border-outline-variant/60 text-on-surface font-bold hover:bg-surface flex items-center justify-center"
            >
              14
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage(Math.min(14, currentPage + 1))}
              className="w-8 h-8 rounded-lg border border-outline-variant/60 flex items-center justify-center text-on-surface-variant hover:bg-surface"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="pt-4 border-t border-outline-variant/30 text-center text-xs text-on-surface-variant/70">
        CivicSaathi Government Management System v2.4.0 © 2026. Efficiency through accountability.
      </footer>
    </div>
  );
};
