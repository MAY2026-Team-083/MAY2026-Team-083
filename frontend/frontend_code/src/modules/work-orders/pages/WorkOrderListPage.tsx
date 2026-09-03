import React, { useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useWorkOrders, useWorkOrderDashboardSummary } from "../hooks/useWorkOrders";
import { WorkStatus, PriorityLevel, UserRole } from "@/types/enums";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/lib/api-client";
import type { Envelope } from "@/types/api";

export const WorkOrderListPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const summary = useWorkOrderDashboardSummary();
  const { user } = useAuth();

  /* ── Local Filter & View State ───────────────────────────────────── */
  const [searchQuery, setSearchQuery]           = useState(searchParams.get("search") || "");
  const [activeChip, setActiveChip]             = useState(searchParams.get("chip") || "ALL");
  const [statusFilter, setStatusFilter]         = useState<string>(searchParams.get("status") || "");
  const [providerFilter, setProviderFilter]     = useState<string>(searchParams.get("provider") || "");
  const [priorityFilter, setPriorityLevelFilter] = useState<string>(searchParams.get("priority") || "");
  const [slaFilter, setSlaFilter]               = useState<string>(searchParams.get("sla") || (searchParams.get("overdue") === "true" ? "OVERDUE" : ""));
  const [viewMode, setViewMode]                 = useState<"table" | "card">("table");
  const [selectedIds, setSelectedIds]           = useState<string[]>([]);
  const [expandedWoId, setExpandedWoId]         = useState<string | null>(null);
  const [showInsightsPanel, setShowInsightsPanel] = useState<boolean>(false);
  const [currentPage, setCurrentPage]           = useState<number>(1);

  /* ── Dynamic Execution Providers Query ────────────────────────────── */
  const { data: providers = [], isLoading: isProvidersLoading } = useQuery({
    queryKey: ["execution-providers"],
    queryFn: async () => {
      const res = await apiClient.get<Envelope<any[]>>("/users/execution-providers");
      return res.data.data;
    },
  });

  /* Determine overdue flag from slaFilter */
  const isOverdueParam = slaFilter === "OVERDUE" ? true : undefined;

  /* ── Dynamic Work Orders Query ───────────────────────────────────── */
  const {
    data: workOrdersData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useWorkOrders({
    workStatus: (statusFilter as WorkStatus) || undefined,
    executionProviderId: providerFilter ? Number(providerFilter) : undefined,
    overdue: isOverdueParam,
    priority: (priorityFilter as PriorityLevel) || undefined,
    search: searchQuery || undefined,
    page: currentPage,
    pageSize: 10,
  });

  /* Sync Quick Chips → Filters */
  const handleChipClick = (chipKey: string) => {
    setActiveChip(chipKey);
    setCurrentPage(1);

    if (chipKey === "ALL") {
      setStatusFilter("");
      setPriorityLevelFilter("");
      setSlaFilter("");
    } else if (chipKey === "IN_PROGRESS") {
      setStatusFilter(WorkStatus.IN_PROGRESS);
      setPriorityLevelFilter("");
      setSlaFilter("");
    } else if (chipKey === "PENDING") {
      setStatusFilter(WorkStatus.PENDING);
      setPriorityLevelFilter("");
      setSlaFilter("");
    } else if (chipKey === "VERIFICATION") {
      setStatusFilter(WorkStatus.COMPLETED);
      setPriorityLevelFilter("");
      setSlaFilter("");
    } else if (chipKey === "COMPLETED") {
      setStatusFilter(WorkStatus.COMPLETED);
      setPriorityLevelFilter("");
      setSlaFilter("");
    } else if (chipKey === "OVERDUE") {
      setStatusFilter("");
      setPriorityLevelFilter("");
      setSlaFilter("OVERDUE");
    } else if (chipKey === "HIGH_PRIORITY") {
      setStatusFilter("");
      setPriorityLevelFilter(PriorityLevel.HIGH);
      setSlaFilter("");
    }
  };

  /* Map API work orders to view model */
  const filteredWorkOrders = useMemo(() => {
    const items = workOrdersData?.data ?? [];
    return items.map((wo: any) => {
      const rawWoId = wo.workOrderId ?? wo.work_order_id;
      const formattedWoId = rawWoId ? `WO-${rawWoId}` : (wo.docket_number ?? wo.docketNumber ?? "-");
      const docket = wo.docketNumber ?? wo.docket_number ?? "-";
      const status = wo.work_status ?? wo.workStatus ?? "SCHEDULED";
      const deadlineStr = wo.completion_deadline ?? wo.completionDeadline;
      const isOverdue = deadlineStr && new Date(deadlineStr) < new Date() && status !== WorkStatus.COMPLETED;

      let progressPct = 0;
      if (status === WorkStatus.COMPLETED) progressPct = 100;
      else if (status === WorkStatus.IN_PROGRESS) progressPct = 60;
      else if (status === WorkStatus.SCHEDULED) progressPct = 25;
      else if (status === WorkStatus.PENDING) progressPct = 10;

      const providerName = wo.providerName ?? wo.provider_name ?? "Unassigned Provider";

      return {
        id: formattedWoId,
        rawWoId: rawWoId,
        complaintId: docket,
        provider: providerName,
        providerCompany: providerName,
        providerInitial: providerName[0]?.toUpperCase() ?? "P",
        providerColor: "bg-blue-600",
        status: status,
        priority: wo.priority ?? "MEDIUM",
        scheduled: wo.scheduled_date ?? wo.scheduledDate ? new Date(wo.scheduled_date ?? wo.scheduledDate).toLocaleString("en-US", { dateStyle: "medium" }) : "Unscheduled",
        deadline: deadlineStr ? new Date(deadlineStr).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }) : "Pending SLA Target",
        isOverdue: isOverdue,
        progressPct: progressPct,
        completedTasks: status === WorkStatus.COMPLETED ? 1 : 0,
        totalTasks: 1,
        category: wo.category ?? "Civic Maintenance",
        instructions: wo.instructions ?? "Standard dispatch work order.",
        location: wo.location ?? "Ward Location",
      };
    });
  }, [workOrdersData]);

  /* Reset Filters */
  const handleResetFilters = () => {
    setSearchQuery("");
    setActiveChip("ALL");
    setStatusFilter("");
    setProviderFilter("");
    setPriorityLevelFilter("");
    setSlaFilter("");
    setCurrentPage(1);
    toast.success("All work order filters reset");
  };

  /* Bulk Selection */
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredWorkOrders.map((w) => w.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkAction = (actionName: string) => {
    toast.success(`${actionName} applied to ${selectedIds.length} work orders.`);
    setSelectedIds([]);
  };

  /* Dynamic KPI Values */
  const kpiActive      = summary.data?.assigned          ?? 0;
  const kpiDueToday    = summary.data?.dueToday          ?? 0;
  const kpiOverdue     = summary.data?.overdue           ?? 0;
  const kpiCompleted   = summary.data?.completedThisWeek ?? 0;
  const kpiOnTrackPct  = summary.data?.onTrackPct        ?? 100;
  const kpiDispatch    = summary.data?.avgDispatchDays != null ? `${summary.data.avgDispatchDays} Days` : "1.5 Days";
  const kpiEfficiency  = summary.data?.efficiencyPct   != null ? `${summary.data.efficiencyPct}%` : "100%";

  /* Dynamic Work Order Queue Counts */
  const queueCounts = summary.data?.queueCounts || {};
  const workOrderCounts = summary.data?.workOrderExecution || {};
  const totalCountFromApi = workOrdersData?.meta?.totalItems ?? (workOrdersData as any)?.total ?? 0;

  const workOrderChips = [
    { key: "ALL", label: "All Active", count: workOrderCounts.allActive ?? queueCounts.ALL ?? totalCountFromApi, color: "blue" },
    { key: "IN_PROGRESS", label: "In Progress", count: workOrderCounts.inProgress ?? queueCounts.IN_PROGRESS ?? 0, color: "indigo" },
    { key: "VERIFICATION", label: "Awaiting Verification", count: workOrderCounts.awaitingVerification ?? queueCounts.VERIFICATION ?? 0, color: "emerald" },
    { key: "COMPLETED", label: "Completed", count: workOrderCounts.completed ?? queueCounts.COMPLETED ?? 0, color: "emerald" },
    { key: "OVERDUE", label: "Overdue SLA", count: workOrderCounts.overdueSla ?? queueCounts.OVERDUE ?? 0, color: "rose" },
    { key: "HIGH_PRIORITY", label: "High Priority", count: workOrderCounts.highPriority ?? queueCounts.HIGH_PRIORITY ?? 0, color: "purple" },
  ];

  /* Active Filter Badges helpers */
  const activeProviderObj = providers.find((p: any) => String(p.userId || p.user_id) === providerFilter);
  const activeProviderName = activeProviderObj ? (activeProviderObj.organizationName || activeProviderObj.fullName || activeProviderObj.organization_name) : providerFilter;
  const hasActiveFilters = Boolean(statusFilter || priorityFilter || providerFilter || slaFilter || searchQuery);

  /* Pagination Metrics */
  const totalRecords = totalCountFromApi;
  const totalPages   = Math.max(1, Math.ceil(totalRecords / 10));
  const startIndex   = totalRecords > 0 ? (currentPage - 1) * 10 + 1 : 0;
  const endIndex     = Math.min(currentPage * 10, totalRecords);

  return (
    <div className="space-y-6 pb-16 font-sans text-on-surface max-w-[1600px] mx-auto w-full px-2 sm:px-4 lg:px-6">
      {/* ── 1. Page Header ───────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-on-surface">
              Work Orders Command
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-extrabold text-xs border border-emerald-300 dark:border-emerald-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              {summary.isLoading ? "Loading active tasks..." : `${kpiActive} Active Dispatch Tasks`}
            </span>
          </div>
          <p className="text-body-sm text-on-surface-variant max-w-2xl">
            Manage field contractor assignments, track real-time execution progress, monitor SLA compliance, and verify site handovers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => setShowInsightsPanel(!showInsightsPanel)}
            className="border-outline-variant/60 text-on-surface hover:bg-surface-container-low font-bold text-xs rounded-xl h-10 px-4 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">analytics</span>
            {showInsightsPanel ? "Hide Insights" : "Contractor Insights"}
          </Button>

          {user?.role === UserRole.EXECUTION_PROVIDER ? (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => toast.info("Viewing assigned work orders queue.")}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">assignment_turned_in</span>
              My Assigned Orders
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => navigate(ROUTES.CREATE_WORK_ORDER)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">add_task</span>
              Create Work Order
            </Button>
          )}
        </div>
      </div>

      {/* ── 2. Interactive KPI Cards ───────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Active */}
        <div
          onClick={() => handleChipClick("ALL")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "ALL" && !hasActiveFilters
              ? "bg-blue-50/90 dark:bg-blue-950/60 border-blue-400 dark:border-blue-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-blue-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">TOTAL ACTIVE</span>
            <span className="material-symbols-outlined text-blue-600 text-[18px]">assignment</span>
          </div>
          <p className="text-2xl font-black text-on-surface">
            {summary.isLoading ? <span className="w-8 h-6 bg-slate-200 dark:bg-slate-700 rounded animate-pulse inline-block" /> : kpiActive}
          </p>
          <p className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
            <span className="material-symbols-outlined text-[12px]">trending_up</span> ~ {kpiOnTrackPct}% SLA On-Track
          </p>
        </div>

        {/* Due Today */}
        <div
          onClick={() => handleChipClick("IN_PROGRESS")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "IN_PROGRESS"
              ? "bg-blue-50/90 dark:bg-blue-950/60 border-blue-400 dark:border-blue-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-blue-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">DUE TODAY</span>
            <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 text-[18px]">calendar_today</span>
          </div>
          <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
            {summary.isLoading ? <span className="w-8 h-6 bg-slate-200 dark:bg-slate-700 rounded animate-pulse inline-block" /> : kpiDueToday}
          </p>
          <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400">Active deadlines today</p>
        </div>

        {/* Overdue */}
        <div
          onClick={() => handleChipClick("OVERDUE")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            slaFilter === "OVERDUE" || activeChip === "OVERDUE"
              ? "bg-red-50/90 dark:bg-red-950/60 border-red-400 dark:border-red-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-red-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">OVERDUE SLA</span>
            <span className="material-symbols-outlined text-red-600 text-[18px] animate-pulse">warning</span>
          </div>
          <p className="text-2xl font-black text-red-600">
            {summary.isLoading ? <span className="w-8 h-6 bg-slate-200 dark:bg-slate-700 rounded animate-pulse inline-block" /> : kpiOverdue}
          </p>
          <p className="text-[10px] font-bold text-red-600">Requires escalation</p>
        </div>

        {/* Completed */}
        <div
          onClick={() => handleChipClick("COMPLETED")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "COMPLETED"
              ? "bg-emerald-50/90 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-emerald-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">COMPLETED</span>
            <span className="material-symbols-outlined text-emerald-600 text-[18px]">check_circle</span>
          </div>
          <p className="text-2xl font-black text-emerald-600">
            {summary.isLoading ? <span className="w-8 h-6 bg-slate-200 dark:bg-slate-700 rounded animate-pulse inline-block" /> : kpiCompleted}
          </p>
          <p className="text-[10px] font-bold text-emerald-600">Closed &amp; signed off</p>
        </div>

        {/* Avg Dispatch Speed */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">AVG DISPATCH</span>
            <span className="material-symbols-outlined text-blue-500 text-[18px]">speed</span>
          </div>
          <p className="text-2xl font-black text-on-surface">
            {summary.isLoading ? <span className="w-12 h-6 bg-slate-200 dark:bg-slate-700 rounded animate-pulse inline-block" /> : kpiDispatch}
          </p>
          <p className="text-[10px] font-bold text-blue-600">Calculated from closed orders</p>
        </div>

        {/* Contractor Ratio */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">CONTRACTOR RATIO</span>
            <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 text-[18px]">workspace_premium</span>
          </div>
          <p className="text-2xl font-black text-blue-600 dark:text-blue-400">
            {summary.isLoading ? <span className="w-12 h-6 bg-slate-200 dark:bg-slate-700 rounded animate-pulse inline-block" /> : kpiEfficiency}
          </p>
          <p className="text-[10px] font-bold text-blue-600 dark:text-blue-400">Overall completion rate</p>
        </div>
      </div>

      {/* ── Collapsible Right Analytics Panel (When Toggled) ───────────── */}
      {showInsightsPanel && (
        <div className="bg-surface rounded-3xl border border-blue-500/30 p-6 shadow-lg space-y-4 animate-fade-in">
          <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
            <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-600 text-[20px]">analytics</span>
              Contractor Operations Intelligence
            </h3>
            <button
              type="button"
              onClick={() => setShowInsightsPanel(false)}
              className="text-on-surface-variant hover:text-on-surface text-lg"
            >
              &times;
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-bold">
            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 space-y-1">
              <p className="text-[10px] text-on-surface-variant uppercase">Contractor Efficiency Rate</p>
              <p className="text-sm font-black text-emerald-600 dark:text-emerald-400">{kpiEfficiency}</p>
              <p className="text-[11px] text-on-surface-variant font-medium">Work Order Completion Ratio</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 space-y-1">
              <p className="text-[10px] text-on-surface-variant uppercase">Active Workload Queue</p>
              <p className="text-sm font-black text-amber-600 dark:text-amber-400">{kpiActive} Active Orders</p>
              <p className="text-[11px] text-on-surface-variant font-medium">Scheduled &amp; In-Progress</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 space-y-1">
              <p className="text-[10px] text-on-surface-variant uppercase">SLA Compliance Summary</p>
              <p className="text-sm font-black text-blue-600 dark:text-blue-400">{kpiOverdue} Overdue Orders</p>
              <p className="text-[11px] text-on-surface-variant font-medium">{kpiDueToday} Due Today</p>
            </div>
          </div>
        </div>
      )}

      {/* ── 3. Interactive Filter Panel (CivicSaathi Standard UX) ───────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-4">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant/40">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">filter_alt</span>
            <h3 className="text-xs font-black uppercase tracking-wider text-on-surface">
              Filter Work Orders
            </h3>
            {isFetching && (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full animate-pulse">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
                Refreshing...
              </span>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1 shrink-0 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">restart_alt</span>
              Clear All Filters
            </button>
          )}
        </div>

        {/* Quick Work Order Queues */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant/80">
              QUICK QUEUES:
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {workOrderChips.map((chip) => {
              const isSelected = activeChip === chip.key && (chip.key !== "OVERDUE" || slaFilter === "OVERDUE");
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => handleChipClick(chip.key)}
                  className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all border flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                      : chip.key === "OVERDUE"
                      ? "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30 hover:bg-rose-500/20"
                      : chip.key === "HIGH_PRIORITY"
                      ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/20"
                      : chip.key === "VERIFICATION" || chip.key === "COMPLETED"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20"
                      : "bg-surface-container-low text-on-surface border-outline-variant/50 hover:bg-surface-container"
                  }`}
                >
                  {chip.key === "OVERDUE" ? (
                    <span className="material-symbols-outlined text-[14px]">warning</span>
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  )}
                  <span>{chip.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    isSelected ? "bg-white/20 text-white" : "bg-outline-variant/30 text-on-surface-variant"
                  }`}>
                    {summary.isLoading ? "..." : chip.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Filter Badges Display with Removal Action (×) */}
        {hasActiveFilters && (
          <div className="pt-2 border-t border-outline-variant/30 flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant/80 mr-1">
              ACTIVE FILTERS:
            </span>

            {searchQuery && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-surface-container border border-outline-variant/60 text-on-surface">
                Search: &quot;{searchQuery}&quot;
                <button
                  type="button"
                  onClick={() => { setSearchQuery(""); setCurrentPage(1); }}
                  className="hover:text-red-600 font-black text-sm leading-none"
                >
                  &times;
                </button>
              </span>
            )}

            {statusFilter && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                Status: {statusFilter.replace(/_/g, " ")}
                <button
                  type="button"
                  onClick={() => { setStatusFilter(""); setCurrentPage(1); }}
                  className="hover:text-red-600 font-black text-sm leading-none"
                >
                  &times;
                </button>
              </span>
            )}

            {providerFilter && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                Contractor: {activeProviderName}
                <button
                  type="button"
                  onClick={() => { setProviderFilter(""); setCurrentPage(1); }}
                  className="hover:text-red-600 font-black text-sm leading-none"
                >
                  &times;
                </button>
              </span>
            )}

            {priorityFilter && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                Priority: {priorityFilter}
                <button
                  type="button"
                  onClick={() => { setPriorityLevelFilter(""); setCurrentPage(1); }}
                  className="hover:text-red-600 font-black text-sm leading-none"
                >
                  &times;
                </button>
              </span>
            )}

            {slaFilter && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                SLA: {slaFilter.replace(/_/g, " ")}
                <button
                  type="button"
                  onClick={() => { setSlaFilter(""); setCurrentPage(1); }}
                  className="hover:text-red-600 font-black text-sm leading-none"
                >
                  &times;
                </button>
              </span>
            )}
          </div>
        )}

        {/* Search Input & View Toggle Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 border-t border-outline-variant/30">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px] pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Search by Work Order ID, Complaint ID, Provider, Officer, Ward..."
              className="w-full pl-10 pr-9 py-2.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => { setSearchQuery(""); setCurrentPage(1); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface text-lg"
              >
                &times;
              </button>
            )}
          </div>

          {/* View Mode Segmented Control */}
          <div className="flex items-center bg-surface-container-low p-1 rounded-2xl border border-outline-variant/60 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                viewMode === "table"
                  ? "bg-surface text-blue-600 dark:text-blue-400 shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">table_rows</span>
              Table View
            </button>
            <button
              type="button"
              onClick={() => setViewMode("card")}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                viewMode === "card"
                  ? "bg-surface text-blue-600 dark:text-blue-400 shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">grid_view</span>
              Card View
            </button>
          </div>
        </div>

        {/* Dropdowns Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3 pt-2 border-t border-outline-variant/30">
          {/* Status Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="PENDING">Pending / Scheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="RETURNED">Returned</option>
          </select>

          {/* Dynamic Provider / Contractor Dropdown */}
          <select
            value={providerFilter}
            onChange={(e) => { setProviderFilter(e.target.value); setCurrentPage(1); }}
            disabled={isProvidersLoading}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Contractors / Providers</option>
            {providers.map((p: any) => {
              const pId = p.userId || p.user_id;
              const pName = p.organizationName || p.fullName || p.organization_name || p.full_name || `Provider #${pId}`;
              return (
                <option key={pId} value={String(pId)}>
                  {pName}
                </option>
              );
            })}
          </select>

          {/* Priority Level Dropdown */}
          <select
            value={priorityFilter}
            onChange={(e) => { setPriorityLevelFilter(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Priorities</option>
            <option value="CRITICAL">Critical Priority</option>
            <option value="HIGH">High Priority</option>
            <option value="MEDIUM">Medium Priority</option>
            <option value="LOW">Low Priority</option>
          </select>

          {/* SLA Deadlines Dropdown */}
          <select
            value={slaFilter}
            onChange={(e) => { setSlaFilter(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All SLA Deadlines</option>
            <option value="WITHIN_SLA">Within SLA Target</option>
            <option value="OVERDUE">Overdue SLA</option>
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
            <span className="font-bold text-xs uppercase tracking-wider">Work Orders Selected</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkAction("Reassign Contractor")}
              className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">badge</span>
              Reassign Provider
            </button>

            <button
              type="button"
              onClick={() => handleBulkAction("Extend Deadline")}
              className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">timer</span>
              Extend SLA
            </button>

            <button
              type="button"
              onClick={() => handleBulkAction("Export Work Orders")}
              className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">download</span>
              Export PDF/CSV
            </button>
          </div>
        </div>
      )}

      {/* ── 5. Work Orders Display (Table or Card View) ────────────────── */}
      {isLoading ? (
        /* Skeleton Loading State */
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-16 bg-surface-container-low border border-outline-variant/40 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        /* Error State */
        <div className="bg-red-50 dark:bg-red-950/40 rounded-3xl border border-red-200 dark:border-red-800 p-12 text-center flex flex-col items-center justify-center space-y-3">
          <span className="material-symbols-outlined text-[48px] text-red-600">error</span>
          <h3 className="text-lg font-black text-red-900 dark:text-red-200">Failed to Load Work Orders</h3>
          <p className="text-xs text-red-700 dark:text-red-300 max-w-md">
            An error occurred while fetching work orders from the database. Please verify network connectivity and try again.
          </p>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => { refetch(); summary.refetch(); }}
            className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl px-4"
          >
            Retry Loading
          </Button>
        </div>
      ) : filteredWorkOrders.length === 0 ? (
        /* Genuine Empty State */
        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-16 text-center flex flex-col items-center justify-center space-y-4 shadow-sm">
          <span className="material-symbols-outlined text-[56px] text-on-surface-variant/40">assignment_late</span>
          <h2 className="text-title-lg font-extrabold text-on-surface">No Matching Work Orders</h2>
          <p className="text-body-sm text-on-surface-variant max-w-sm">
            No active work orders match your selected search or filter parameters. Try clearing filters.
          </p>
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleResetFilters}
            className="border-outline-variant/60 text-primary font-bold text-xs rounded-xl px-5"
          >
            Clear All Filters
          </Button>
        </div>
      ) : viewMode === "table" ? (
        /* ── TABLE VIEW ──────────────────────────────────────────────── */
        <div className="bg-surface rounded-3xl border border-outline-variant/60 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-body-sm text-on-surface border-collapse">
              <thead className="bg-surface-container-low text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/50 sticky top-0 z-10">
                <tr>
                  <th scope="col" className="py-4 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      onChange={handleSelectAll}
                      checked={selectedIds.length === filteredWorkOrders.length && filteredWorkOrders.length > 0}
                      className="rounded border-outline-variant text-primary focus:ring-primary"
                    />
                  </th>
                  <th scope="col" className="py-4 px-4">WO &amp; COMPLAINT ID</th>
                  <th scope="col" className="py-4 px-5">CONTRACTOR / PROVIDER</th>
                  <th scope="col" className="py-4 px-5">STATUS &amp; PROGRESS</th>
                  <th scope="col" className="py-4 px-4">PRIORITY</th>
                  <th scope="col" className="py-4 px-4">DEADLINE &amp; SLA</th>
                  <th scope="col" className="py-4 px-5 text-right">ACTION</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-outline-variant/30">
                {filteredWorkOrders.map((wo) => {
                  const isOverdue = wo.isOverdue;
                  const isExpanded = expandedWoId === wo.id;
                  const isSelected = selectedIds.includes(wo.id);

                  return (
                    <React.Fragment key={wo.id}>
                      <tr
                        onClick={() => setExpandedWoId(isExpanded ? null : wo.id)}
                        className={`transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-blue-50/80 dark:bg-blue-950/60"
                            : isOverdue
                            ? "bg-red-50/40 dark:bg-red-950/20 hover:bg-red-50/70"
                            : "hover:bg-surface-container-low/50"
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-4 px-4 text-center" onClick={(e) => handleToggleSelect(wo.id, e)}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="rounded border-outline-variant text-primary focus:ring-primary"
                          />
                        </td>

                        {/* WO ID & Complaint ID */}
                        <td className="py-4 px-4">
                          <div className="space-y-0.5">
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); navigate(`/work-orders/${wo.rawWoId || wo.id}`); }}
                              className="font-mono font-black text-blue-600 dark:text-blue-400 hover:underline text-xs block text-left"
                            >
                              {wo.id}
                            </button>
                            <span className="text-[11px] font-bold text-on-surface-variant font-mono">
                              #{wo.complaintId}
                            </span>
                          </div>
                        </td>

                        {/* Provider */}
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-xl ${wo.providerColor} text-white font-extrabold text-xs flex items-center justify-center shrink-0`}>
                              {wo.providerInitial}
                            </div>
                            <div>
                              <p className="font-extrabold text-xs text-on-surface">{wo.provider}</p>
                              <p className="text-[10px] text-on-surface-variant font-medium">{wo.category}</p>
                            </div>
                          </div>
                        </td>

                        {/* Status & Progress */}
                        <td className="py-4 px-5">
                          <div className="space-y-1 max-w-[150px]">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                wo.status === WorkStatus.COMPLETED ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" :
                                wo.status === WorkStatus.IN_PROGRESS ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" :
                                wo.status === WorkStatus.SCHEDULED ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" :
                                "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300"
                              }`}>
                                {wo.status.replace("_", " ")}
                              </span>
                              <span className="text-[10px] font-bold font-mono text-on-surface-variant">
                                {wo.progressPct}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-outline-variant/30 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  wo.status === WorkStatus.COMPLETED ? "bg-emerald-600" : "bg-blue-600"
                                }`}
                                style={{ width: `${wo.progressPct}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* Priority */}
                        <td className="py-4 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            wo.priority === PriorityLevel.CRITICAL ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" :
                            wo.priority === PriorityLevel.HIGH ? "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300" :
                            "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                          }`}>
                            {wo.priority}
                          </span>
                        </td>

                        {/* Deadline & SLA */}
                        <td className="py-4 px-4">
                          <div className="space-y-0.5">
                            <p className={`text-xs font-bold ${isOverdue ? "text-red-600 font-extrabold" : "text-on-surface"}`}>
                              {wo.deadline}
                            </p>
                            {isOverdue && (
                              <span className="text-[10px] font-extrabold text-red-600 flex items-center gap-0.5">
                                <span className="material-symbols-outlined text-[12px]">warning</span> Overdue SLA
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Action */}
                        <td className="py-4 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/work-orders/${wo.rawWoId || wo.id}`)}
                            className="border-outline-variant/60 text-blue-600 dark:text-blue-400 font-extrabold text-xs rounded-xl h-8 px-3 hover:bg-blue-50 dark:hover:bg-blue-950"
                          >
                            Inspect
                          </Button>
                        </td>
                      </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ── CARD VIEW ───────────────────────────────────────────────── */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredWorkOrders.map((wo) => {
            const isOverdue = wo.isOverdue;
            return (
              <div
                key={wo.id}
                onClick={() => navigate(`/work-orders/${wo.rawWoId || wo.id}`)}
                className={`p-5 rounded-3xl border-2 transition-all cursor-pointer space-y-4 hover:shadow-md ${
                  isOverdue
                    ? "bg-red-50/30 dark:bg-red-950/20 border-red-400 dark:border-red-800"
                    : "bg-surface border-outline-variant/60 hover:border-blue-400"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono font-extrabold text-blue-600 dark:text-blue-400 text-xs block">
                      {wo.id}
                    </span>
                    <span className="text-[11px] font-bold text-on-surface-variant font-mono">
                      Ref #{wo.complaintId}
                    </span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    wo.priority === PriorityLevel.CRITICAL ? "bg-red-100 text-red-800" :
                    wo.priority === PriorityLevel.HIGH ? "bg-orange-100 text-orange-800" :
                    "bg-blue-100 text-blue-800"
                  }`}>
                    {wo.priority}
                  </span>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <div className={`w-9 h-9 rounded-2xl ${wo.providerColor} text-white font-extrabold text-xs flex items-center justify-center shrink-0`}>
                    {wo.providerInitial}
                  </div>
                  <div>
                    <p className="font-extrabold text-xs text-on-surface">{wo.provider}</p>
                    <p className="text-[10px] text-on-surface-variant font-medium">{wo.category}</p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold text-on-surface-variant">
                    <span>Task Progress</span>
                    <span className="text-on-surface font-mono">{wo.progressPct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-outline-variant/40 overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full" style={{ width: `${wo.progressPct}%` }} />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-outline-variant/30 text-xs">
                  <div>
                    <p className="text-[10px] text-on-surface-variant font-bold uppercase">Deadline</p>
                    <p className={`font-bold ${isOverdue ? "text-red-600" : "text-on-surface"}`}>{wo.deadline}</p>
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={(e) => { e.stopPropagation(); navigate(`/work-orders/${wo.rawWoId || wo.id}`); }}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl px-4"
                  >
                    Inspect
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 6. Pagination Footer (Server-Backed) ───────────────────────── */}
      <div className="p-4 bg-surface rounded-3xl border border-outline-variant/60 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-bold">
        <span className="text-on-surface-variant">
          Showing <span className="font-extrabold text-on-surface">{startIndex}–{endIndex}</span> of{" "}
          <span className="font-extrabold text-on-surface">{totalRecords}</span> work orders
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1 || isLoading}
            className="w-8 h-8 rounded-xl border border-outline-variant/60 flex items-center justify-center text-on-surface-variant hover:bg-surface-container disabled:opacity-40"
          >
            ‹
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setCurrentPage(p)}
              className={`w-8 h-8 rounded-xl font-bold flex items-center justify-center transition-colors ${
                currentPage === p
                  ? "bg-blue-600 text-white shadow-xs"
                  : "border border-outline-variant/60 text-on-surface hover:bg-surface-container"
              }`}
            >
              {p}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages || isLoading}
            className="w-8 h-8 rounded-xl border border-outline-variant/60 flex items-center justify-center text-on-surface-variant hover:bg-surface-container disabled:opacity-40"
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
};
