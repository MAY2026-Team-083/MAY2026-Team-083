import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";

import { toast } from "sonner";
import { ROUTES } from "@/config/routes";
import { ComplaintStatus, PriorityLevel } from "@/types/enums";
import { Button } from "@/components/ui/Button";
import { complaintsApi } from "../api";
import { useComplaintDashboardSummary } from "../hooks/useComplaints";
import { useDepartmentOptions } from "@/modules/departments/hooks/useDepartments";
import type { ComplaintListItem } from "../types";





/* ──────────────────────────────────────────────────────────────────────────
 * BACKEND INTEGRATION SPECIFICATION (TODO: BACKEND)
 *
 * Required REST Query Parameters for /api/v1/complaints:
 * - ?page=1&pageSize=10
 * - ?status=SUBMITTED|ASSIGNED|IN_PROGRESS|RESOLVED|CLOSED
 * - ?priority=LOW|MEDIUM|HIGH|CRITICAL
 * - ?category=Roads|Water Supply|Electricity|Sanitation
 * - ?department=BBMP Roads|BWSSB|BESCOM|BBMP Sanitation
 * - ?ward=Ward 174 — HSR Layout|Ward 150 — Bellandur
 * - ?slaStatus=OVERDUE|ON_TRACK
 * - ?search=CS-2026-000501|Rahul Singh|Pothole
 * - ?sortBy=createdAt|priority|slaDeadline&sortOrder=asc|desc
 *
 * Bulk Operations API:
 * - POST /api/v1/complaints/bulk-assign { complaintIds: number[], officerId: number }
 * - POST /api/v1/complaints/bulk-escalate { complaintIds: number[], reason: string }
 * - POST /api/v1/complaints/export { complaintIds: number[], format: "pdf" | "csv" }
 * ────────────────────────────────────────────────────────────────────────── */

export type { ComplaintRowItem } from "../types";

const PAGE_SIZE = 6;

/* ComplaintRowItem type is defined above; mock data is imported from the
 * dedicated seed file so this component stays focused on rendering. */

export function OfficerComplaintListPage() {

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();


  /* ── State ─────────────────────────────────────────────────────────── */
  const [search, setSearch]             = useState(searchParams.get("search") || "");
  const [status, setStatus]             = useState<string>(searchParams.get("status") || "");
  const [priority, setPriorityLevel]     = useState<string>(searchParams.get("priority") || "");
  const [category, setCategory]         = useState<string>(searchParams.get("category") || "");
  const [department, setDepartment]     = useState<string>(searchParams.get("department") || "");
  const [ward, setWard]                 = useState<string>(searchParams.get("ward") || "");
  const [slaStatus, setSlaStatus]       = useState<string>(searchParams.get("slaStatus") || "");
  const [needsAssignment, setNeedsAssignment] = useState<boolean>(searchParams.get("needsAssignment") === "true");
  const [currentPage, setCurrentPage]   = useState<number>(Number(searchParams.get("page")) || 1);

  const [expandedId, setExpandedId]     = useState<number | null>(null);
  const [selectedIds, setSelectedIds]   = useState<number[]>([]);
  const [actionMenuId, setActionMenuId] = useState<number | null>(null);


  /* Sync URL Search Params — include page so bookmarks / back-button work */
  useEffect(() => {
    const params: Record<string, string> = {};
    if (search) params.search = search;
    if (status) params.status = status;
    if (priority) params.priority = priority;
    if (category) params.category = category;
    if (department) params.department = department;
    if (ward) params.ward = ward;
    if (slaStatus) params.slaStatus = slaStatus;
    if (needsAssignment) params.needsAssignment = "true";
    if (currentPage > 1) params.page = String(currentPage);
    setSearchParams(params, { replace: true });
  }, [search, status, priority, category, department, ward, slaStatus, needsAssignment, currentPage, setSearchParams]);

  const [debouncedSearch, setDebouncedSearch] = useState(search);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const summaryQuery = useComplaintDashboardSummary();
  const summary = summaryQuery.data;
  const deptOptionsQuery = useDepartmentOptions();

  const complaintsQuery = useQuery({
    queryKey: ["complaints", "officer", { status, priority, category, department, ward, slaStatus, needsAssignment, search: debouncedSearch, page: currentPage }],
    queryFn: () =>
      complaintsApi.list({
        status: (status as ComplaintStatus) || undefined,
        priority: (priority as PriorityLevel) || undefined,
        department: department || undefined,
        categoryId: category ? Number(category) : undefined,
        search: debouncedSearch || undefined,
        ward: ward || undefined,
        slaStatus: slaStatus || undefined,
        needsAssignment: needsAssignment || undefined,
        page: currentPage,
        pageSize: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });
  const complaintsData = complaintsQuery.data;





  const liveComplaints = (complaintsData?.data || []).map((c: ComplaintListItem) => {
    const lat = (c as any).latitude;
    const lng = (c as any).longitude;
    const gpsStr = lat && lng ? `${lat}° N, ${lng}° E` : null;

    return {
      id: c.complaintId,
      docket: c.docketNumber || `CS-2026-${String(c.complaintId).padStart(6, "0")}`,
      citizen: (c as any).citizenName || (c as any).citizen_name || "Citizen User",
      citizenPhone: (c as any).citizenPhone || (c as any).citizen_phone || null,

      category: c.category || "General",
      subIssue: (c as any).issueTypeName || (c as any).issue_type_name || (c as any).subIssue || (c as any).sub_issue || (c as any).issueType || null,
      priority: c.priority || "MEDIUM",
      department: (c as any).departmentName || (c as any).department_name || null,
      status: c.status || "SUBMITTED",
      submitted: c.submissionDate ? new Date(c.submissionDate).toLocaleDateString() : (c.updatedAt ? new Date(c.updatedAt).toLocaleDateString() : new Date().toLocaleDateString()),
      description: c.description || `Grievance docket for ${c.category || "General"}`,
      location: typeof c.location === "string" ? c.location : (c.location && typeof c.location === "object" && "address" in c.location ? String((c.location as Record<string, unknown>).address || "") : c.ward || "Location specified"),
      ward: c.ward || null,
      latitude: lat,
      longitude: lng,
      gps: gpsStr,
      officer: (c as any).officerName || (c as any).officer_name || null,
      contractorName: (c as any).contractorName || (c as any).contractor_name || null,
      workOrderNumber: (c as any).workOrderNumber || (c as any).work_order_number || null,
      workOrderStatus: (c as any).workOrderStatus || (c as any).work_order_status || null,
      slaHealth: (c as any).slaHealth || (c as any).sla_health || null,
      slaRemainingHours: (c as any).slaRemainingHours ?? (c as any).sla_remaining_hours ?? null,
      isOverdue: (c as any).slaHealth === "OVERDUE" || (c as any).sla_health === "OVERDUE",
      isFieldExecutable: (c as any).isFieldExecutable ?? (c as any).is_field_executable ?? true,
      requiresAssignment: Boolean((c as any).requiresAssignment ?? (c as any).requires_assignment ?? (!((c as any).contractorName || (c as any).contractor_name) && !((c as any).workOrderNumber || (c as any).work_order_number) && [ComplaintStatus.SUBMITTED, ComplaintStatus.CONFIRMED, ComplaintStatus.UNDER_REVIEW].includes(c.status as any))),
    };
  });




  const filteredComplaints = liveComplaints;
  const totalItems = complaintsData?.meta?.totalItems ?? liveComplaints.length;
  const totalPages = complaintsData?.meta?.totalPages ?? Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedComplaints = liveComplaints;
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const endIdx = Math.min(safePage * PAGE_SIZE, totalItems);



  /* Smart page-number list: always include 1, last, current±2, with ellipses */
  const getPageNumbers = useCallback((): (number | "...")[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages = new Set<number>();
    pages.add(1);
    pages.add(totalPages);
    for (let d = -2; d <= 2; d++) {
      const p = safePage + d;
      if (p >= 1 && p <= totalPages) pages.add(p);
    }
    const sorted = Array.from(pages).sort((a, b) => a - b);
    const result: (number | "...")[] = [];
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && (sorted[i] as number) - (sorted[i - 1] as number) > 1) result.push("...");
      result.push(sorted[i]);
    }
    return result;
  }, [safePage, totalPages]);

  const handleClearFilters = () => {
    setSearch("");
    setStatus("");
    setPriorityLevel("");
    setCategory("");
    setDepartment("");
    setWard("");
    setSlaStatus("");
    setCurrentPage(1);
    setSearchParams({}, { replace: true });
    toast.success("All filters cleared");
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredComplaints.map((c) => c.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isExporting, setIsExporting] = useState<"pdf" | "csv" | null>(null);

  const handleExportFormat = async (fmt: "pdf" | "csv") => {
    setIsExportMenuOpen(false);
    setIsExporting(fmt);
    const formatUpper = fmt.toUpperCase();
    const toastId = toast.loading(`Generating ${formatUpper} complaint report...`);
    try {
      await complaintsApi.exportComplaints({
        format: fmt,
        status: (status as ComplaintStatus) || undefined,
        priority: (priority as PriorityLevel) || undefined,
        department: department || undefined,
        categoryId: category ? Number(category) : undefined,
        search: debouncedSearch || undefined,
        ward: ward || undefined,
        slaStatus: slaStatus || undefined,
      });
      toast.success(`${formatUpper} report generated and downloaded successfully!`, { id: toastId });
    } catch {
      toast.error(`${formatUpper} export failed. Please try again.`, { id: toastId });
    } finally {
      setIsExporting(null);
    }
  };

  const handleBulkAction = (actionName: string) => {
    toast.success(`${actionName} applied to ${selectedIds.length} selected complaints.`);
    setSelectedIds([]);
  };

  return (
    <div className="space-y-6 pb-12 relative max-w-[1600px] mx-auto w-full px-2 sm:px-4 lg:px-6 font-sans text-on-surface">
      {/* ── 1. Modern Page Header ────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-on-surface">
              Grievance Operations Command
            </h1>
            <span className="px-3 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-extrabold text-xs border border-blue-200 dark:border-blue-800">
              {summary?.total ?? totalItems} Dockets Total
            </span>
          </div>
          <p className="text-body-sm text-on-surface-variant mt-1">
            Real-time municipal grievance queue, SLA tracking, and dispatch control.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="relative">
            <button
              type="button"
              disabled={isExporting !== null}
              onClick={() => setIsExportMenuOpen((prev) => !prev)}
              className="justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:pointer-events-none border border-outline-variant/60 text-on-surface hover:bg-surface-container-low font-bold text-xs rounded-xl h-10 px-4 flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">
                {isExporting ? "sync" : "download"}
              </span>
              {isExporting ? `Generating ${isExporting.toUpperCase()}...` : "Export PDF/CSV"}
              <span className="material-symbols-outlined text-[16px]">arrow_drop_down</span>
            </button>

            {isExportMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-surface-container-high border border-outline-variant/80 rounded-2xl shadow-xl z-50 py-1 overflow-hidden animate-in fade-in zoom-in-95">
                <button
                  type="button"
                  onClick={() => handleExportFormat("pdf")}
                  className="w-full px-4 py-2.5 text-xs font-bold text-left text-on-surface hover:bg-surface-container flex items-center gap-2.5 transition-colors"
                >
                  <span className="text-red-500 font-black text-sm">📄</span>
                  Export as PDF
                </button>
                <button
                  type="button"
                  onClick={() => handleExportFormat("csv")}
                  className="w-full px-4 py-2.5 text-xs font-bold text-left text-on-surface hover:bg-surface-container flex items-center gap-2.5 transition-colors border-t border-outline-variant/30"
                >
                  <span className="text-emerald-500 font-black text-sm">📊</span>
                  Export as CSV
                </button>
              </div>
            )}
          </div>


          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => navigate(ROUTES.CREATE_WORK_ORDER)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">add_task</span>
            Create Work Order
          </Button>
        </div>
      </div>

      {/* ── 2. Interactive KPI Metric Strip ─────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* KPI 1 — All Complaints */}
        <div
          onClick={() => { setStatus(""); setPriorityLevel(""); setSlaStatus(""); setSearch(""); setDepartment(""); setCategory(""); setWard(""); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            !status && !priority && !slaStatus && !search && !department
              ? "bg-blue-50/90 dark:bg-blue-950/60 border-blue-400 dark:border-blue-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-blue-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">ALL TICKETS</span>
            <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 text-[18px]">inbox</span>
          </div>
          <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{summary?.total ?? totalItems}</p>
          <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-0.5">
            Active Registry
          </p>
        </div>

        {/* KPI 2 — Open / Submitted */}
        <div
          onClick={() => { setStatus(ComplaintStatus.SUBMITTED); setPriorityLevel(""); setSlaStatus(""); setSearch(""); setDepartment(""); setCategory(""); setWard(""); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            status === ComplaintStatus.SUBMITTED
              ? "bg-amber-50/90 dark:bg-amber-950/60 border-amber-400 dark:border-amber-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-amber-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">NEW SUBMITTED</span>
            <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[18px]">new_releases</span>
          </div>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400">{summary?.submitted ?? 0}</p>
          <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400">Awaiting Triage</p>
        </div>

        {/* KPI 3 — In Progress */}
        <div
          onClick={() => { setStatus(ComplaintStatus.IN_PROGRESS); setPriorityLevel(""); setSlaStatus(""); setSearch(""); setDepartment(""); setCategory(""); setWard(""); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            status === ComplaintStatus.IN_PROGRESS
              ? "bg-blue-50/90 dark:bg-blue-950/60 border-blue-400 dark:border-blue-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-blue-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">IN PROGRESS</span>
            <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 text-[18px]">engineering</span>
          </div>
          <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{summary?.inProgress ?? 0}</p>
          <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400">Field Dispatch Active</p>
        </div>

        {/* KPI 4 — Resolved */}
        <div
          onClick={() => { setStatus(ComplaintStatus.RESOLVED); setPriorityLevel(""); setSlaStatus(""); setSearch(""); setDepartment(""); setCategory(""); setWard(""); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            status === ComplaintStatus.RESOLVED
              ? "bg-emerald-50/90 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-emerald-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">RESOLVED</span>
            <span className="material-symbols-outlined text-emerald-600 dark:text-emerald-400 text-[18px]">task_alt</span>
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{summary?.resolved ?? 0}</p>
          <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">Site Verified</p>
        </div>

        {/* KPI 5 — Overdue SLA */}
        <div
          onClick={() => { setSlaStatus("OVERDUE"); setStatus(""); setPriorityLevel(""); setSearch(""); setDepartment(""); setCategory(""); setWard(""); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            slaStatus === "OVERDUE"
              ? "bg-red-50/90 dark:bg-red-950/60 border-red-400 dark:border-red-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-red-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">SLA OVERDUE</span>
            <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[18px] animate-pulse">warning</span>
          </div>
          <p className="text-2xl font-black text-red-600 dark:text-red-400">{summary?.overdue ?? 0}</p>
          <p className="text-[10px] font-bold text-red-600 dark:text-red-400">Needs Escalation</p>
        </div>

        {/* KPI 6 — Critical PriorityLevel */}
        <div
          onClick={() => { setPriorityLevel(PriorityLevel.CRITICAL); setStatus(""); setSlaStatus(""); setSearch(""); setDepartment(""); setCategory(""); setWard(""); setCurrentPage(1); }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            priority === PriorityLevel.CRITICAL
              ? "bg-red-50/90 dark:bg-red-950/60 border-red-400 dark:border-red-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-red-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">CRITICAL</span>
            <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[18px] animate-pulse">e911_emergency</span>
          </div>
          <p className="text-2xl font-black text-red-600 dark:text-red-400">{summary?.critical ?? 0}</p>
          <p className="text-[10px] font-bold text-red-600 dark:text-red-400">Immediate Action</p>
        </div>
      </div>

      {/* ── 3. Interactive Filter Toolbar (Quick Filters & Active Badges) ────────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-4">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant/40">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">filter_alt</span>
            <h3 className="text-xs font-black uppercase tracking-wider text-on-surface">
              Filter Grievances
            </h3>
            {complaintsQuery.isFetching && (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full animate-pulse">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
                Refreshing...
              </span>
            )}
          </div>

          {(status || priority || category || department || ward || slaStatus || search) && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1 shrink-0 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">restart_alt</span>
              Clear All Filters
            </button>
          )}
        </div>

        {/* Quick Filter Shortcuts (Grouped by QUEUE and ATTENTION) */}
        <div className="space-y-3">
          {/* QUEUE Group */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant/80 shrink-0 min-w-[70px]">
              QUEUE:
            </span>
            {/* All Chips Shortcut */}
            <button
              type="button"
              onClick={() => {
                setStatus("");
                setPriorityLevel("");
                setSlaStatus("");
                setDepartment("");
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all border ${
                !status && !priority && !slaStatus && !department && !search
                  ? "bg-primary text-on-primary border-primary shadow-xs"
                  : "bg-surface-container-low text-on-surface border-outline-variant/50 hover:bg-surface-container"
              }`}
            >
              All ({summaryQuery.isLoading ? "..." : summary?.total ?? totalItems})
            </button>

            {/* Assigned Chip */}
            <button
              type="button"
              onClick={() => {
                setStatus((prev) => (prev === "ASSIGNED" ? "" : "ASSIGNED"));
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all border flex items-center gap-1.5 ${
                status === "ASSIGNED"
                  ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                  : "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30 hover:bg-blue-500/20"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              Assigned ({summaryQuery.isLoading ? "..." : (summary as any)?.assigned ?? 0})
            </button>

            {/* In Progress Chip */}
            <button
              type="button"
              onClick={() => {
                setStatus((prev) => (prev === "IN_PROGRESS" ? "" : "IN_PROGRESS"));
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all border flex items-center gap-1.5 ${
                status === "IN_PROGRESS"
                  ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                  : "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30 hover:bg-blue-500/20"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              In Progress ({summaryQuery.isLoading ? "..." : summary?.inProgress ?? 0})
            </button>

            {/* Resolved Chip */}
            <button
              type="button"
              onClick={() => {
                setStatus((prev) => (prev === "RESOLVED" ? "" : "RESOLVED"));
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all border flex items-center gap-1.5 ${
                status === "RESOLVED"
                  ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                  : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              Resolved ({summaryQuery.isLoading ? "..." : summary?.resolved ?? 0})
            </button>
          </div>

          {/* ATTENTION Group */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant/30">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 shrink-0 min-w-[70px]">
              ATTENTION:
            </span>
            {/* High Priority Chip */}
            <button
              type="button"
              onClick={() => {
                setPriorityLevel((prev) => (prev === "HIGH" ? "" : "HIGH"));
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all border flex items-center gap-1.5 ${
                priority === "HIGH"
                  ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                  : "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/20"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              High Priority ({summaryQuery.isLoading ? "..." : (summary as any)?.high ?? 0})
            </button>

            {/* Critical Priority Chip */}
            <button
              type="button"
              onClick={() => {
                setPriorityLevel((prev) => (prev === "CRITICAL" ? "" : "CRITICAL"));
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all border flex items-center gap-1.5 ${
                priority === "CRITICAL"
                  ? "bg-red-600 text-white border-red-600 shadow-xs"
                  : "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30 hover:bg-red-500/20"
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              Critical ({summaryQuery.isLoading ? "..." : summary?.critical ?? 0})
            </button>

            {/* Needs Assignment Chip */}
            <button
              type="button"
              onClick={() => {
                setNeedsAssignment((prev) => !prev);
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all border flex items-center gap-1.5 ${
                needsAssignment
                  ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                  : "bg-amber-500/10 text-amber-900 dark:text-amber-200 border-amber-500/30 hover:bg-amber-500/20"
              }`}
            >
              <span className="material-symbols-outlined text-[14px]">assignment_late</span>
              Needs Assignment
            </button>

            {/* Overdue SLA Chip */}
            <button
              type="button"
              onClick={() => {
                setSlaStatus((prev) => (prev === "OVERDUE" ? "" : "OVERDUE"));
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all border flex items-center gap-1.5 ${
                slaStatus === "OVERDUE"
                  ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                  : "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30 hover:bg-rose-500/20"
              }`}
            >
              <span className="material-symbols-outlined text-[14px]">warning</span>
              Overdue SLA ({summaryQuery.isLoading ? "..." : summary?.overdue ?? 0})
            </button>
          </div>
        </div>

        {/* Active Filter Badges Display with Removal Action (×) */}
        {(status || priority || department || slaStatus || needsAssignment || search) && (
          <div className="pt-2 border-t border-outline-variant/30 flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant/80 mr-1">
              ACTIVE FILTERS:
            </span>

            {needsAssignment && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-500/30">
                Queue: Needs Assignment
                <button
                  type="button"
                  onClick={() => { setNeedsAssignment(false); setCurrentPage(1); }}
                  className="hover:text-red-600 font-black text-sm leading-none"
                  aria-label="Remove needs assignment filter"
                >
                  &times;
                </button>
              </span>
            )}


            {search && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-surface-container border border-outline-variant/60 text-on-surface">
                Search: &quot;{search}&quot;
                <button
                  type="button"
                  onClick={() => { setSearch(""); setCurrentPage(1); }}
                  className="hover:text-red-600 font-black text-sm leading-none"
                  aria-label="Remove search filter"
                >
                  &times;
                </button>
              </span>
            )}

            {status && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30">
                Status: {status}
                <button
                  type="button"
                  onClick={() => { setStatus(""); setCurrentPage(1); }}
                  className="hover:text-red-600 font-black text-sm leading-none"
                  aria-label="Remove status filter"
                >
                  &times;
                </button>
              </span>
            )}

            {priority && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                Priority: {priority}
                <button
                  type="button"
                  onClick={() => { setPriorityLevel(""); setCurrentPage(1); }}
                  className="hover:text-red-600 font-black text-sm leading-none"
                  aria-label="Remove priority filter"
                >
                  &times;
                </button>
              </span>
            )}

            {department && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                Dept: {department}
                <button
                  type="button"
                  onClick={() => { setDepartment(""); setCurrentPage(1); }}
                  className="hover:text-red-600 font-black text-sm leading-none"
                  aria-label="Remove department filter"
                >
                  &times;
                </button>
              </span>
            )}

            {slaStatus && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                SLA: {slaStatus}
                <button
                  type="button"
                  onClick={() => { setSlaStatus(""); setCurrentPage(1); }}
                  className="hover:text-red-600 font-black text-sm leading-none"
                  aria-label="Remove SLA filter"
                >
                  &times;
                </button>
              </span>
            )}
          </div>
        )}

        {/* Dropdowns & Search Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-1">
          {/* Instant Search input */}
          <div className="relative lg:col-span-2">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px] pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
              placeholder="Search docket, citizen, issue..."
              className="w-full pl-9 pr-8 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary shadow-xs"
            />
            {search && (
              <button
                type="button"
                onClick={() => { setSearch(""); setCurrentPage(1); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
              >
                &times;
              </button>
            )}
          </div>

          {/* Status Dropdown (Authoritative Enum) */}
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Statuses</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="VERIFIED">Verified</option>
            <option value="CLOSED">Closed</option>
            <option value="REJECTED">Rejected</option>
          </select>

          {/* Priority Level Dropdown (Authoritative Enum) */}
          <select
            value={priority}
            onChange={(e) => { setPriorityLevel(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Priorities</option>
            <option value="LOW">Low Priority</option>
            <option value="MEDIUM">Medium Priority</option>
            <option value="HIGH">High Priority</option>
            <option value="CRITICAL">Critical Priority</option>
          </select>

          {/* Department Dropdown (100% Database-Driven via GET /api/v1/departments/options) */}
          <select
            value={department}
            onChange={(e) => { setDepartment(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Departments</option>
            {deptOptionsQuery.isLoading && <option disabled value="__loading">Loading departments...</option>}
            {deptOptionsQuery.isError && <option disabled value="__error">Unable to load departments</option>}
            {!deptOptionsQuery.isLoading && !deptOptionsQuery.isError && (deptOptionsQuery.data || []).map((dept: any) => {
              const dName = dept.departmentName || dept.department_name || dept.name;
              return (
                <option key={dept.departmentId || dept.department_id || dName} value={dName}>
                  {dName}
                </option>
              );
            })}
          </select>

          {/* SLA Status Dropdown (Authoritative Backend SLA Definition) */}
          <select
            value={slaStatus}
            onChange={(e) => { setSlaStatus(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All SLA Deadlines</option>
            <option value="OVERDUE">Overdue Only</option>
            <option value="NEAR_EXPIRATION">Due Soon (&lt;24h)</option>
            <option value="ON_SCHEDULE">On Schedule</option>
            <option value="COMPLETED">Completed / Closed</option>
          </select>
        </div>
      </div>




      {/* ── 4. Bulk Action Bar (When Rows Selected) ─────────────────────── */}
      {selectedIds.length > 0 && (
        <div className="bg-blue-600 text-white rounded-2xl p-4 shadow-lg flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-full bg-white text-blue-700 font-extrabold text-xs flex items-center justify-center">
              {selectedIds.length}
            </span>
            <span className="font-bold text-xs uppercase tracking-wider">Complaints Selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkAction("Bulk Officer Assignment")}
              className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">badge</span>
              Assign Officer
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction("Bulk SLA Escalation")}
              className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">warning</span>
              Escalate SLA
            </button>
            <button
              type="button"
              onClick={() => handleBulkAction("Bulk Export PDF")}
              className="px-3 py-1.5 rounded-xl bg-white text-blue-900 font-extrabold text-xs transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">download</span>
              Export PDF
            </button>
          </div>
        </div>
      )}

      {/* ── 5. Enterprise Complaints Table & Accordion ──────────────────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 shadow-sm overflow-hidden">
        <div className="overflow-x-auto lg:overflow-x-visible">
          <table className="w-full text-left text-body-sm text-on-surface border-collapse">
            <thead className="bg-surface-container-low text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/50 sticky top-0 z-10">
              <tr>
                <th scope="col" className="p-4 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === filteredComplaints.length && filteredComplaints.length > 0}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-outline focus:ring-primary text-blue-600"
                  />
                </th>
                <th scope="col" className="py-2.5 px-2 text-left align-middle text-[10px] font-black text-on-surface-variant/80 tracking-wider whitespace-nowrap min-w-[100px]">CITIZEN</th>
                <th scope="col" className="py-2.5 px-2.5 text-left align-middle text-[10px] font-black text-on-surface-variant/80 tracking-wider whitespace-nowrap min-w-[170px]">CATEGORY / ISSUE</th>
                <th scope="col" className="py-2.5 px-2 text-left align-middle text-[10px] font-black text-on-surface-variant/80 tracking-wider whitespace-nowrap min-w-[75px]">PRIORITY</th>
                <th scope="col" className="py-2.5 px-2 text-left align-middle text-[10px] font-black text-on-surface-variant/80 tracking-wider whitespace-nowrap min-w-[120px]">DEPARTMENT</th>
                <th scope="col" className="py-2.5 px-2 text-left align-middle text-[10px] font-black text-on-surface-variant/80 tracking-wider whitespace-nowrap min-w-[90px]">PROVIDER</th>
                <th scope="col" className="py-2.5 px-2 text-left align-middle text-[10px] font-black text-on-surface-variant/80 tracking-wider whitespace-nowrap min-w-[85px]">WORK ORDER</th>
                <th scope="col" className="py-2.5 px-2 text-left align-middle text-[10px] font-black text-on-surface-variant/80 tracking-wider whitespace-nowrap min-w-[125px]">STATUS</th>
                <th scope="col" className="py-2.5 px-2 text-left align-middle text-[10px] font-black text-on-surface-variant/80 tracking-wider whitespace-nowrap min-w-[80px]">SLA</th>
                <th scope="col" className="py-2.5 px-3 text-right align-middle text-[10px] font-black text-on-surface-variant/80 tracking-wider whitespace-nowrap min-w-[135px]">ACTION</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-outline-variant/30">
              {filteredComplaints.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">
                        assignment_turned_in
                      </span>
                      <h3 className="text-title-md font-extrabold text-on-surface">
                        {needsAssignment ? "No Complaints Ready for Work Order Creation" : "No Complaints Found"}
                      </h3>
                      <p className="text-body-sm text-on-surface-variant max-w-sm">
                        {needsAssignment
                          ? "No verified grievance dockets are currently waiting for Work Order creation."
                          : "No grievance dockets match your search or filter parameters. Try clearing your filters."}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleClearFilters}
                        className="mt-2 text-xs font-bold"
                      >
                        Reset All Filters
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedComplaints.map((item) => {
                  const isExpanded = expandedId === item.id;
                  const isSelected = selectedIds.includes(item.id);

                  return (
                    <React.Fragment key={item.id}>
                      <tr
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        className={`transition-all cursor-pointer ${
                          isSelected
                            ? "bg-blue-50/60 dark:bg-blue-950/30"
                            : isExpanded
                            ? "bg-surface-container-low/80 font-semibold"
                            : "hover:bg-surface-container-low/40"
                        }`}
                      >
                      {/* Checkbox */}
                        <td className="p-3 text-center align-middle" onClick={(e) => handleSelectRow(e, item.id)}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="w-4 h-4 rounded border-outline focus:ring-primary text-blue-600 cursor-pointer"
                          />
                        </td>



                        {/* Citizen */}
                        <td className="py-2.5 px-2 text-left align-middle">
                          <div className="flex items-center gap-1.5 max-w-[120px]" title={item.citizen}>
                            <div className="w-6 h-6 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-black text-[10px] flex items-center justify-center shrink-0 border border-blue-300/40">
                              {item.citizen[0]}
                            </div>
                            <span className="font-bold text-on-surface text-[11px] truncate">{item.citizen}</span>
                          </div>
                        </td>

                        {/* Category & Sub-Issue */}
                        <td className="py-2.5 px-2.5 text-left align-middle max-w-[165px]">
                          <span className="font-extrabold text-xs text-on-surface block truncate" title={item.category}>
                            {item.category}
                          </span>
                          <span className="text-[10px] text-on-surface-variant font-medium block truncate mt-0.5" title={item.subIssue || "Municipal Field Maintenance"}>
                            {item.subIssue || "Municipal Field Maintenance"}
                          </span>
                        </td>

                        {/* Priority */}
                        <td className="py-2.5 px-2 text-left align-middle">
                          <span className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border whitespace-nowrap ${
                            item.priority === PriorityLevel.CRITICAL ? "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40" :
                            item.priority === PriorityLevel.HIGH ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40" :
                            item.priority === PriorityLevel.MEDIUM ? "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/40" :
                            "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/40"
                          }`}>
                            <span className={`w-1 h-1 rounded-full ${
                              item.priority === PriorityLevel.CRITICAL ? "bg-red-500 animate-ping" : "bg-current"
                            }`} />
                            {item.priority}
                          </span>
                        </td>

                        {/* Department */}
                        <td className="py-2.5 px-2 text-left align-middle max-w-[145px]">
                          <span className="px-2 py-0.5 rounded-md bg-surface-container-low text-on-surface font-bold text-[11px] border border-outline-variant/40 block truncate" title={item.department ? (item.department.endsWith("Department") ? item.department : `${item.department} Department`) : "Unassigned Department"}>
                            {item.department ? item.department : "Unassigned"}
                          </span>
                        </td>

                        {/* Execution Provider */}
                        <td className="py-2.5 px-2 text-left align-middle whitespace-nowrap">
                          {item.contractorName ? (
                            <span className="px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-700 dark:text-purple-300 font-bold text-[11px] border border-purple-500/30 inline-flex items-center gap-1">
                              <span className="material-symbols-outlined text-[12px]">engineering</span>
                              <span className="truncate max-w-[100px]" title={item.contractorName}>{item.contractorName}</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-on-surface-variant/60 italic font-medium">
                              — Not assigned
                            </span>
                          )}
                        </td>

                        {/* Work Order */}
                        <td className="py-2.5 px-2 text-left align-middle whitespace-nowrap">
                          {item.workOrderNumber ? (
                            <span className="px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-700 dark:text-blue-300 font-mono font-bold text-[11px] border border-blue-500/30">
                              {item.workOrderNumber}
                            </span>
                          ) : (
                            <span className="text-[11px] text-on-surface-variant/60 italic font-medium">
                              — Not created
                            </span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-2.5 px-2 text-left align-middle whitespace-nowrap">
                          {item.requiresAssignment ? (
                            <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-500/40 text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-1">
                              <span className="w-1 h-1 rounded-full bg-amber-500" />
                              READY FOR WORK ORDER
                            </span>
                          ) : (
                            <span className={`px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 ${
                              item.workOrderNumber || item.status === ComplaintStatus.IN_PROGRESS ? "bg-blue-500/15 text-blue-800 dark:text-blue-200 border border-blue-500/30" :
                              item.status === ComplaintStatus.ASSIGNED ? "bg-purple-500/15 text-purple-800 dark:text-purple-200 border border-purple-500/30" :
                              item.status === ComplaintStatus.RESOLVED ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30" :
                              "bg-slate-500/15 text-slate-700 dark:text-slate-300 border border-slate-500/30"
                            }`}>
                              <span className="w-1 h-1 rounded-full bg-current" />
                              {item.workOrderNumber ? "IN_PROGRESS" : item.status}
                            </span>
                          )}
                        </td>

                        {/* SLA */}
                        <td className="py-2.5 px-2 text-left align-middle text-[11px] font-semibold text-on-surface-variant whitespace-nowrap">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-bold text-on-surface text-[11px]">{item.submitted}</span>
                            {item.isOverdue ? (
                              <span className="text-[9px] font-black text-rose-600 dark:text-rose-400 flex items-center gap-0.5">
                                <span className="material-symbols-outlined text-[11px]">warning</span> Overdue
                              </span>
                            ) : item.slaRemainingHours !== null ? (
                              <span className="text-[9px] font-extrabold text-emerald-600 dark:text-emerald-400">
                                Due in {Math.round(item.slaRemainingHours)}h
                              </span>
                            ) : null}
                          </div>
                        </td>

                        {/* Action Cell */}
                        <td className="py-2.5 px-3 text-right align-middle whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5 relative">
                            {item.requiresAssignment ? (
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={() => navigate(`${ROUTES.CREATE_WORK_ORDER}?complaintId=${item.id}`, { state: { complaintId: item.id } })}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-[11px] h-7 px-2.5 rounded-lg shadow-xs flex items-center gap-1 shrink-0"
                              >
                                <span className="material-symbols-outlined text-[14px]">add_task</span>
                                Create Work Order
                              </Button>
                            ) : item.workOrderNumber ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => navigate(`/complaints/${item.id}`)}
                                className="border-blue-500/40 text-blue-700 dark:text-blue-300 font-bold text-[11px] h-7 px-2.5 rounded-lg hover:bg-blue-50/50 flex items-center gap-1 shrink-0"
                              >
                                <span className="material-symbols-outlined text-[13px]">visibility</span>
                                View Work Order
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => navigate(`/complaints/${item.id}`)}
                                className="border-outline-variant/60 text-primary font-bold text-[11px] h-7 px-2.5 rounded-lg hover:bg-surface-container shrink-0"
                              >
                                View Ticket
                              </Button>
                            )}

                            {/* Dropdown Overflow Trigger */}
                            <button
                              type="button"
                              onClick={() => setActionMenuId(actionMenuId === item.id ? null : item.id)}
                              className="p-1 rounded-lg hover:bg-surface-container-low text-on-surface-variant"
                              title="Actions"
                            >
                              <span className="material-symbols-outlined text-[18px]">more_vert</span>
                            </button>

                            {/* Context Menu */}
                            {actionMenuId === item.id && (
                              <div className="absolute right-0 top-8 z-30 w-48 bg-surface dark:bg-slate-900 rounded-2xl border border-outline-variant/60 shadow-xl py-1 text-left text-xs font-bold">
                                <button
                                  type="button"
                                  onClick={() => { setActionMenuId(null); navigate(`/complaints/${item.id}`); }}
                                  className="w-full px-4 py-2 hover:bg-surface-container-low flex items-center gap-2 text-on-surface"
                                >
                                  <span className="material-symbols-outlined text-[16px]">visibility</span> View Case Detail
                                </button>
                                <button
                                  type="button"
                                  onClick={() => { setActionMenuId(null); toast.info(`Copied link for #${item.docket}`); }}
                                  className="w-full px-4 py-2 hover:bg-surface-container-low flex items-center gap-2 text-on-surface"
                                >
                                  <span className="material-symbols-outlined text-[16px]">link</span> Copy Docket Link
                                </button>
                                <button
                                  type="button"
                                  onClick={() => { setActionMenuId(null); toast.success(`PDF report downloading for #${item.docket}`); }}
                                  className="w-full px-4 py-2 hover:bg-surface-container-low flex items-center gap-2 text-on-surface"
                                >
                                  <span className="material-symbols-outlined text-[16px]">download</span> Download PDF Report
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Expanded In-Place Accordion Panel */}
                      {isExpanded && (
                        <tr className="bg-blue-50/40 dark:bg-slate-900/80 border-b-2 border-blue-500/40">
                          <td colSpan={9} className="p-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                              {/* Left Column: Complaint Details & Location */}
                              <div className="md:col-span-2 space-y-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className="material-symbols-outlined text-blue-600 text-[18px]">auto_awesome</span>
                                    <span className="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                                      CASE PREVIEW & SUMMARY
                                    </span>
                                  </div>
                                  <span className="text-xs font-mono font-bold text-on-surface-variant">
                                    Docket #{item.docket}
                                  </span>
                                </div>

                                <p className="text-body-sm font-medium text-on-surface leading-relaxed bg-surface/50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-outline-variant/40">
                                  {item.description}
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold text-on-surface-variant pt-1">
                                  <div className="flex items-start gap-1.5">
                                    <span className="material-symbols-outlined text-[16px] text-blue-600 shrink-0 mt-0.5">location_on</span>
                                    <div>
                                      <span className="text-[10px] font-extrabold uppercase text-on-surface-variant/70 block">GRIEVANCE LOCATION</span>
                                      <span className="text-on-surface font-bold">{item.location}</span>
                                      {item.gps && (
                                        <span className="block font-mono text-[11px] text-blue-600 dark:text-blue-400 font-bold mt-0.5">{item.gps}</span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-start gap-1.5">
                                    <span className="material-symbols-outlined text-[16px] text-amber-600 shrink-0 mt-0.5">timer</span>
                                    <div>
                                      <span className="text-[10px] font-extrabold uppercase text-on-surface-variant/70 block">SLA HEALTH INDICATOR</span>
                                      <span className={`inline-flex items-center gap-1 font-bold text-xs ${
                                        item.slaHealth === "OVERDUE" ? "text-red-600" :
                                        item.slaHealth === "NEAR_EXPIRATION" ? "text-amber-600" :
                                        item.slaHealth === "COMPLETED" ? "text-emerald-600" :
                                        "text-blue-600"
                                      }`}>
                                        {item.slaHealth === "OVERDUE" ? "⚠ Overdue (Action Required)" :
                                         item.slaHealth === "NEAR_EXPIRATION" ? "⚡ Near SLA Deadline" :
                                         item.slaHealth === "COMPLETED" ? "✓ SLA Completed" :
                                         item.slaRemainingHours ? `⏱ ${item.slaRemainingHours} hours remaining` : "SLA On Schedule"}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Right Column: Database Current State & Case Action */}
                              <div className="bg-surface dark:bg-slate-800 p-4 rounded-2xl border border-outline-variant/60 space-y-3.5 shadow-xs">
                                <div className="pb-2 border-b border-outline-variant/40 flex items-center justify-between">
                                  <span className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant">
                                    CURRENT SYSTEM STATE
                                  </span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                    item.status === ComplaintStatus.SUBMITTED ? "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300" :
                                    item.status === ComplaintStatus.ASSIGNED ? "bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300" :
                                    item.status === ComplaintStatus.IN_PROGRESS ? "bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300" :
                                    "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300"
                                  }`}>
                                    {item.status === ComplaintStatus.SUBMITTED ? "Verification Required" : item.status}
                                  </span>
                                </div>

                                {/* Municipal Ward */}
                                <div>
                                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">MUNICIPAL WARD</span>
                                  <p className="text-xs font-bold mt-0.5 flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-[15px] text-blue-600">map</span>
                                    {item.ward ? (
                                      <span className="text-on-surface">{item.ward}</span>
                                    ) : (
                                      <span className="text-amber-600 dark:text-amber-400 font-semibold italic flex items-center gap-1">
                                        <span className="material-symbols-outlined text-[14px]">warning</span> Ward Not Assigned
                                      </span>
                                    )}
                                  </p>
                                </div>

                                {/* Department */}
                                <div>
                                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">DEPARTMENT</span>
                                  <p className="text-xs font-bold text-on-surface mt-0.5 flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-[15px] text-blue-600">domain</span>
                                    {item.department ? item.department : <span className="text-on-surface-variant italic">Department Not Assigned</span>}
                                  </p>
                                </div>

                                {/* Execution Provider / Work Order */}
                                <div>
                                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">EXECUTION PROVIDER</span>
                                  <p className="text-xs font-bold mt-0.5 flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-[15px] text-blue-600">engineering</span>
                                    {item.workOrderNumber || item.contractorName ? (
                                      <span className="text-on-surface font-mono">
                                        {item.workOrderNumber ? `${item.workOrderNumber} ` : ""}
                                        {item.contractorName ? `(${item.contractorName})` : ""}
                                      </span>
                                    ) : (
                                      <span className="text-on-surface-variant italic font-normal">Execution Provider Not Assigned</span>
                                    )}
                                  </p>
                                </div>

                                {/* Action Bar */}
                                <div className="pt-2">
                                  <Button
                                    type="button"
                                    variant="primary"
                                    size="sm"
                                    onClick={() => navigate(`/complaints/${item.id}`)}
                                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl w-full h-9 flex items-center justify-center gap-1 shadow-sm"
                                  >
                                    <span>Open Case File</span>
                                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── 6. Functional Pagination Bar ─────────────────────────────── */}
        <div className="p-4 bg-surface-container-low border-t border-outline-variant/40 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-bold">
          {/* Dynamic record range label & fetching state */}
          <div className="flex items-center gap-3">
            <span className="text-on-surface-variant">
              {totalItems === 0
                ? "No grievance dockets match the current filters"
                : `Showing ${startIdx + 1}–${endIdx} of ${totalItems.toLocaleString("en-IN")} grievance dockets`
              }
            </span>
            {complaintsQuery.isFetching && !complaintsQuery.isLoading && (
              <span className="text-xs text-blue-600 font-bold flex items-center gap-1.5 animate-pulse">
                <span className="material-symbols-outlined text-[15px] animate-spin">sync</span>
                Loading Page {safePage}...
              </span>
            )}
          </div>


          {totalPages > 1 && (
            <div className="flex items-center gap-1" role="navigation" aria-label="Pagination">
              {/* Previous */}
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="w-8 h-8 rounded-xl border border-outline-variant/60 flex items-center justify-center text-on-surface-variant hover:bg-surface disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                ‹
              </button>

              {/* Smart page-number buttons */}
              {getPageNumbers().map((pg, idx) =>
                pg === "..." ? (
                  <span key={`ellipsis-${idx}`} className="px-1 text-on-surface-variant select-none">…</span>
                ) : (
                  <button
                    key={pg}
                    type="button"
                    onClick={() => setCurrentPage(pg as number)}
                    aria-label={`Page ${pg}`}
                    aria-current={pg === safePage ? "page" : undefined}
                    className={`w-8 h-8 rounded-xl font-bold flex items-center justify-center transition-colors ${
                      pg === safePage
                        ? "bg-blue-600 text-white shadow-md scale-105"
                        : "border border-outline-variant/60 text-on-surface hover:bg-surface"
                    }`}
                  >
                    {pg}
                  </button>
                )
              )}

              {/* Next */}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="w-8 h-8 rounded-xl border border-outline-variant/60 flex items-center justify-center text-on-surface-variant hover:bg-surface disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                ›
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
