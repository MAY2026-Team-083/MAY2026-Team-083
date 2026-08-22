import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { UserRole, ComplaintStatus, PriorityLevel } from "@/types/enums";
import { ROUTES } from "@/config/routes";
import { useRecentComplaints, useComplaintDashboardSummary } from "../hooks/useComplaints";
import { OfficerComplaintListPage } from "./OfficerComplaintListPage";
import type { ComplaintFilterParams } from "../types";
import { Button } from "@/components/ui/Button";

/* ──────────────────────────────────────────────────────────────────────────
 * BACKEND INTEGRATION NOTES (TODO: BACKEND)
 *
 * Citizen complaint list endpoint: GET /api/v1/complaints/my
 * Query params: ?page=1&pageSize=10&status=SUBMITTED&search=pothole&ward=174
 * Response: { data: ComplaintListItem[], meta: { page, pageSize, totalItems, totalPages } }
 * ────────────────────────────────────────────────────────────────────────── */

export function ComplaintListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // ── Citizen / Exec Provider view state & hooks ──────────────────────
  const currentStatus = (searchParams.get("status") as ComplaintStatus) || undefined;
  const currentSearch = searchParams.get("search") || "";
  const [page, setPage] = useState(1);
  const [localSearch, setLocalSearch] = useState(currentSearch);

  const filters: ComplaintFilterParams = {
    page,
    pageSize: 10,
    status: currentStatus,
    search: currentSearch,
  };

  const { data: summaryData } = useComplaintDashboardSummary();
  const { data, isLoading } = useRecentComplaints(filters);

  // Officers and Analysts get a richer command-center view
  if (
    user?.role === UserRole.DEPARTMENT_OFFICER ||
    user?.role === UserRole.GOVERNMENT_ANALYST
  ) {
    return <OfficerComplaintListPage />;
  }

  const applyFilter = (newFilters: Partial<ComplaintFilterParams>) => {
    setPage(1);
    const updatedStatus = newFilters.status !== undefined ? newFilters.status : filters.status;
    const updatedSearch = newFilters.search !== undefined ? newFilters.search : filters.search;
    const params: Record<string, string> = {};
    if (updatedStatus) params.status = updatedStatus;
    if (updatedSearch) params.search = updatedSearch;
    setSearchParams(params, { replace: true });
  };

  const handleReset = () => {
    setPage(1);
    setLocalSearch("");
    setSearchParams({}, { replace: true });
  };

  const complaints = data?.data ?? [];
  const meta = data?.meta;

  // KPI counts derived dynamically from live API dashboard summary
  const total      = summaryData?.total ?? meta?.totalItems ?? complaints.length;
  const inProgress = summaryData?.inProgress ?? 0;
  const resolved   = summaryData?.resolved ?? 0;
  const pending    = summaryData?.pending ?? 0;

  const activeFilters = [
    filters.status && { key: "status",   label: `Status: ${filters.status}` },
    filters.search && { key: "search",   label: `Search: "${filters.search}"` },
  ].filter(Boolean) as { key: string; label: string }[];

  return (
    <main className="space-y-6 pb-12 max-w-7xl mx-auto w-full font-sans text-on-surface">
      {/* ── 1. Page Header ────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-on-surface">
            My Grievances
          </h1>
          <p className="text-body-sm text-on-surface-variant mt-1">
            Track, manage and review all your submitted civic complaints.
          </p>
        </div>
        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => navigate(ROUTES.SUBMIT_COMPLAINT)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md flex items-center gap-2 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add_circle</span>
          Submit New Complaint
        </Button>
      </div>

      {/* ── 2. KPI Cards ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Total */}
        <div
          onClick={handleReset}
          className={`p-4 rounded-2xl border cursor-pointer transition-all space-y-1 ${
            !filters.status
              ? "bg-blue-50 dark:bg-blue-950/60 border-blue-400 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-blue-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">TOTAL</span>
            <span className="material-symbols-outlined text-blue-600 text-[20px]">folder_open</span>
          </div>
          <p className="text-2xl font-black text-on-surface">{total}</p>
          <p className="text-[11px] font-bold text-on-surface-variant">All complaints</p>
        </div>

        {/* In Progress */}
        <div
          onClick={() => applyFilter({ status: ComplaintStatus.IN_PROGRESS })}
          className={`p-4 rounded-2xl border cursor-pointer transition-all space-y-1 ${
            filters.status === ComplaintStatus.IN_PROGRESS
              ? "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-indigo-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">IN PROGRESS</span>
            <span className="material-symbols-outlined text-indigo-600 text-[20px]">engineering</span>
          </div>
          <p className="text-2xl font-black text-indigo-600">{inProgress}</p>
          <p className="text-[11px] font-bold text-indigo-600">Being actioned</p>
        </div>

        {/* Resolved */}
        <div
          onClick={() => applyFilter({ status: ComplaintStatus.RESOLVED })}
          className={`p-4 rounded-2xl border cursor-pointer transition-all space-y-1 ${
            filters.status === ComplaintStatus.RESOLVED
              ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-emerald-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">RESOLVED</span>
            <span className="material-symbols-outlined text-emerald-600 text-[20px]">task_alt</span>
          </div>
          <p className="text-2xl font-black text-emerald-600">{resolved}</p>
          <p className="text-[11px] font-bold text-emerald-600">Closed & verified</p>
        </div>

        {/* Pending Review */}
        <div
          onClick={() => applyFilter({ status: ComplaintStatus.SUBMITTED })}
          className={`p-4 rounded-2xl border cursor-pointer transition-all space-y-1 ${
            filters.status === ComplaintStatus.SUBMITTED
              ? "bg-amber-50 dark:bg-amber-950/60 border-amber-400 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-amber-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">PENDING</span>
            <span className="material-symbols-outlined text-amber-600 text-[20px]">pending</span>
          </div>
          <p className="text-2xl font-black text-amber-600">{pending}</p>
          <p className="text-[11px] font-bold text-amber-600">Awaiting triage</p>
        </div>
      </div>

      {/* ── 3. Search & Filter Toolbar ────────────────────────────────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Live Search */}
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px] pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                applyFilter({ search: e.target.value });
              }}
              placeholder="Search by docket number or keyword..."
              className="w-full pl-9 pr-8 py-2.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => { setLocalSearch(""); applyFilter({ search: "" }); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface text-lg"
              >
                &times;
              </button>
            )}
          </div>

          {/* Status Filter */}
          <select
            value={filters.status ?? ""}
            onChange={(e) => applyFilter({ status: (e.target.value as ComplaintStatus) || undefined })}
            className="px-3 py-2.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary sm:w-48"
          >
            <option value="">All Statuses</option>
            {Object.values(ComplaintStatus).map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}
              </option>
            ))}
          </select>

          {/* Reset Button */}
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 text-xs font-extrabold text-on-surface-variant hover:text-primary border border-outline-variant/60 rounded-2xl bg-surface-container-low hover:bg-surface-container transition-colors flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">restart_alt</span>
            Clear
          </button>
        </div>

        {/* Active Filter Chips */}
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant/30">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">
              ACTIVE:
            </span>
            {activeFilters.map((f) => (
              <span
                key={f.key}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200 font-bold text-xs border border-blue-200 dark:border-blue-800"
              >
                {f.label}
                <button
                  type="button"
                  onClick={() =>
                    f.key === "status"
                      ? applyFilter({ status: undefined })
                      : applyFilter({ search: "" })
                  }
                  className="ml-0.5 hover:text-blue-950 dark:hover:text-white"
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ── 4. Complaints Table ────────────────────────────────────────── */}
      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[1,2,3,4,5].map((i) => (
            <div key={i} className="h-16 bg-surface-container-low rounded-2xl" />
          ))}
        </div>
      ) : complaints.length === 0 ? (
        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-16 text-center flex flex-col items-center justify-center space-y-4 shadow-sm">
          <span className="material-symbols-outlined text-[56px] text-on-surface-variant/40">inbox</span>
          <h2 className="text-title-lg font-extrabold text-on-surface">No Complaints Found</h2>
          <p className="text-body-sm text-on-surface-variant max-w-sm">
            {activeFilters.length > 0
              ? "No complaints match your current filters. Try clearing them or adjusting your search."
              : "You have not submitted any complaints yet. File your first grievance to get started."}
          </p>
          <div className="flex items-center gap-3 mt-2">
            {activeFilters.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 text-xs font-bold border border-outline-variant/60 rounded-xl hover:bg-surface-container"
              >
                Clear Filters
              </button>
            )}
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => navigate(ROUTES.SUBMIT_COMPLAINT)}
              className="bg-blue-600 text-white font-bold text-xs rounded-xl px-5"
            >
              File New Complaint
            </Button>
          </div>
        </div>
      ) : (
        <div className="bg-surface rounded-3xl border border-outline-variant/60 shadow-sm overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-body-sm text-on-surface border-collapse">
              <thead className="bg-surface-container-low text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/50 sticky top-0 z-10">
                <tr>
                  <th scope="col" className="py-4 px-6">DOCKET ID</th>
                  <th scope="col" className="py-4 px-6">CATEGORY</th>
                  <th scope="col" className="py-4 px-6">LOCATION</th>
                  <th scope="col" className="py-4 px-6">STATUS</th>
                  <th scope="col" className="py-4 px-6">PRIORITY</th>
                  <th scope="col" className="py-4 px-6">LAST UPDATE</th>
                  <th scope="col" className="py-4 px-6 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {complaints.map((c) => {
                  const targetIdentifier = c.docketNumber || c.complaintId.toString();
                  return (
                    <tr
                      key={c.complaintId}
                      onClick={() => navigate(ROUTES.COMPLAINT_DETAIL.replace(":id", encodeURIComponent(targetIdentifier)))}
                      className="hover:bg-surface-container-low/40 transition-colors cursor-pointer group"
                    >
                      <td className="py-4 px-6 font-mono font-extrabold text-blue-600 dark:text-blue-400 text-xs">
                        #{c.docketNumber}
                      </td>
                      <td className="py-4 px-6 font-bold text-xs text-on-surface">
                        {c.category}
                      </td>
                      <td className="py-4 px-6 text-xs text-on-surface-variant font-medium max-w-[200px] truncate" title={c.location}>
                        {c.location}
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide ${
                          c.status === ComplaintStatus.SUBMITTED  ? "bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200" :
                          c.status === ComplaintStatus.IN_PROGRESS? "bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200" :
                          c.status === ComplaintStatus.ASSIGNED   ? "bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-200" :
                          c.status === ComplaintStatus.RESOLVED   ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200" :
                          "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                        }`}>
                          {c.status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          c.priority === PriorityLevel.CRITICAL ? "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300" :
                          c.priority === PriorityLevel.HIGH     ? "bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300" :
                          c.priority === PriorityLevel.MEDIUM   ? "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300" :
                          "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          {c.priority}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-xs font-semibold text-on-surface-variant">
                        {c.updatedAt
                          ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(c.updatedAt))
                          : "—"}
                      </td>
                      <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(ROUTES.COMPLAINT_DETAIL.replace(":id", encodeURIComponent(targetIdentifier)))}
                          className="border-outline-variant/60 text-primary font-bold text-xs h-8 px-3 rounded-xl hover:bg-surface-container opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="sm:hidden divide-y divide-outline-variant/30">
            {complaints.map((c) => {
              const targetIdentifier = c.docketNumber || c.complaintId.toString();
              return (
                <div
                  key={c.complaintId}
                  onClick={() => navigate(ROUTES.COMPLAINT_DETAIL.replace(":id", encodeURIComponent(targetIdentifier)))}
                  className="p-4 hover:bg-surface-container-low/40 transition-colors cursor-pointer space-y-2"
                >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-extrabold text-blue-600 text-xs">#{c.docketNumber}</span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                    c.status === ComplaintStatus.RESOLVED ? "bg-emerald-100 text-emerald-800" :
                    c.status === ComplaintStatus.IN_PROGRESS ? "bg-blue-100 text-blue-800" :
                    "bg-amber-100 text-amber-900"
                  }`}>
                    {c.status.replace(/_/g, " ")}
                  </span>
                </div>
                <p className="font-bold text-xs text-on-surface">{c.category}</p>
                <p className="text-xs text-on-surface-variant truncate">{c.location}</p>
              </div>
            );
          })}
          </div>

          {/* Pagination Footer */}
          {meta && meta.totalPages > 1 && (
            <div className="p-4 bg-surface-container-low border-t border-outline-variant/40 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-bold">
              <span className="text-on-surface-variant">
                Page <span className="font-black text-on-surface">{meta.page}</span> of{" "}
                <span className="font-black text-on-surface">{meta.totalPages}</span>{" "}
                ({meta.totalItems} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={meta.page <= 1 || isLoading}
                  className="px-4 py-2 border border-outline-variant/60 rounded-xl hover:bg-surface-container disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={meta.page >= meta.totalPages || isLoading}
                  className="px-4 py-2 border border-outline-variant/60 rounded-xl hover:bg-surface-container disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
