import React, { useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useWorkOrders, useWorkOrderDashboardSummary } from "../hooks/useWorkOrders";
import { WorkStatus, PriorityLevel, UserRole } from "@/types/enums";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";

/* ─────────────────────────────────────────────────────────────────────────────
 * Rich Mock Work Orders Dataset (12 comprehensive records)
 * ───────────────────────────────────────────────────────────────────────────── */



const RICH_MOCK_WORK_ORDERS: RichWorkOrder[] = [
  {
    id: "WO-2026-000801",
    complaintId: "CS-2026-000501",
    provider: "Team Beta",
    providerCompany: "Civic Repairs Ltd",
    providerInitial: "B",
    providerColor: "bg-emerald-500",
    providerRating: 4.9,
    providerSuccessRate: 98,
    providerActiveJobs: 1,
    providerAvgDays: 1.4,
    status: WorkStatus.IN_PROGRESS,
    priority: PriorityLevel.HIGH,
    scheduled: "Jul 15, 2026",
    deadline: "Jul 18, 2026",
    overdueDays: null,
    progressPct: 75,
    completedTasks: 6,
    totalTasks: 8,
    ward: "Ward 174 — HSR Layout",
    category: "Roads & Potholes",
    officer: "Er. Priya Menon",
    instructions: "Excavate damaged asphalt cave-in, lay binder course and compact hot-mix asphalt.",
    location: "27th Main Rd, HSR Layout Sector 1, Bengaluru",
    updatedAt: "30 mins ago",
    hasPhotoProof: true,
  },
  {
    id: "WO-2026-000795",
    complaintId: "CS-2026-000498",
    provider: "Team Alpha",
    providerCompany: "Apex Infra Solutions",
    providerInitial: "A",
    providerColor: "bg-amber-500",
    providerRating: 4.2,
    providerSuccessRate: 92,
    providerActiveJobs: 5,
    providerAvgDays: 2.3,
    status: WorkStatus.PENDING,
    priority: PriorityLevel.CRITICAL,
    scheduled: "Jul 12, 2026",
    deadline: "Jul 14, 2026",
    overdueDays: 3,
    progressPct: 15,
    completedTasks: 1,
    totalTasks: 8,
    ward: "Ward 150 — Bellandur",
    category: "Water Supply",
    officer: "Unassigned",
    instructions: "Urgent main 200mm drinking water pipe leak replacement near 14th Main junction.",
    location: "14th Main Rd, Bellandur, Bengaluru",
    updatedAt: "2 hours ago",
    hasPhotoProof: false,
  },
  {
    id: "WO-2026-000788",
    complaintId: "CS-2026-000490",
    provider: "Maintenance Squad",
    providerCompany: "Municipal Sanitation Squad",
    providerInitial: "M",
    providerColor: "bg-slate-500",
    providerRating: 4.5,
    providerSuccessRate: 94,
    providerActiveJobs: 2,
    providerAvgDays: 1.9,
    status: WorkStatus.COMPLETED,
    priority: PriorityLevel.LOW,
    scheduled: "Jul 10, 2026",
    deadline: "Jul 12, 2026",
    overdueDays: null,
    progressPct: 100,
    completedTasks: 8,
    totalTasks: 8,
    ward: "Ward 160 — Koramangala",
    category: "Sanitation & Sewage",
    officer: "Er. Amit Patil",
    instructions: "Desilt storm water drain and clear plastic debris blockage near 80ft Road.",
    location: "80ft Road, Koramangala 4th Block, Bengaluru",
    updatedAt: "1 day ago",
    hasPhotoProof: true,
  },
  {
    id: "WO-2026-000812",
    complaintId: "CS-2026-000515",
    provider: "Team Beta",
    providerCompany: "Civic Repairs Ltd",
    providerInitial: "B",
    providerColor: "bg-emerald-500",
    providerRating: 4.9,
    providerSuccessRate: 98,
    providerActiveJobs: 1,
    providerAvgDays: 1.4,
    status: WorkStatus.IN_PROGRESS,
    priority: PriorityLevel.MEDIUM,
    scheduled: "Jul 16, 2026",
    deadline: "Jul 19, 2026",
    overdueDays: null,
    progressPct: 50,
    completedTasks: 4,
    totalTasks: 8,
    ward: "Ward 174 — HSR Layout",
    category: "Street Lighting",
    officer: "Eng. Rajesh Sharma",
    instructions: "Replace 12 faulty 120W LED fixtures along Green Glen Layout entrance.",
    location: "Green Glen Layout Main Gate, Bellandur",
    updatedAt: "4 hours ago",
    hasPhotoProof: true,
  },
  {
    id: "WO-2026-000815",
    complaintId: "CS-2026-000520",
    provider: "Rapid Response",
    providerCompany: "FastTrack Civic Services",
    providerInitial: "R",
    providerColor: "bg-red-500",
    providerRating: 4.7,
    providerSuccessRate: 96,
    providerActiveJobs: 2,
    providerAvgDays: 1.1,
    status: "VERIFICATION",
    priority: PriorityLevel.HIGH,
    scheduled: "Jul 17, 2026",
    deadline: "Jul 20, 2026",
    overdueDays: null,
    progressPct: 90,
    completedTasks: 7,
    totalTasks: 8,
    ward: "Ward 148 — BTM Layout",
    category: "Drainage & Flooding",
    officer: "Er. Priya Menon",
    instructions: "High pressure jetting of blocked sewage line & installation of safety manhole cover.",
    location: "100ft Ring Road, BTM Layout, Bengaluru",
    updatedAt: "1 hour ago",
    hasPhotoProof: true,
  },
  {
    id: "WO-2026-000820",
    complaintId: "CS-2026-000524",
    provider: "Team Alpha",
    providerCompany: "Apex Infra Solutions",
    providerInitial: "A",
    providerColor: "bg-amber-500",
    providerRating: 4.2,
    providerSuccessRate: 92,
    providerActiveJobs: 5,
    providerAvgDays: 2.3,
    status: WorkStatus.IN_PROGRESS,
    priority: PriorityLevel.MEDIUM,
    scheduled: "Jul 17, 2026",
    deadline: "Jul 21, 2026",
    overdueDays: null,
    progressPct: 35,
    completedTasks: 3,
    totalTasks: 8,
    ward: "Ward 162 — Jayanagar",
    category: "Waste Management",
    officer: "Er. Amit Patil",
    instructions: "Clear illegal commercial dumping site near BDA Complex and sanitize area.",
    location: "Jayanagar 9th Block Bus Stand, Bengaluru",
    updatedAt: "5 hours ago",
    hasPhotoProof: false,
  },
  {
    id: "WO-2026-000825",
    complaintId: "CS-2026-000530",
    provider: "Team Gamma",
    providerCompany: "Municipal Works Dept",
    providerInitial: "G",
    providerColor: "bg-blue-500",
    providerRating: 4.5,
    providerSuccessRate: 94,
    providerActiveJobs: 3,
    providerAvgDays: 1.9,
    status: WorkStatus.PENDING,
    priority: PriorityLevel.HIGH,
    scheduled: "Jul 18, 2026",
    deadline: "Jul 22, 2026",
    overdueDays: null,
    progressPct: 10,
    completedTasks: 1,
    totalTasks: 8,
    ward: "Ward 155 — Whitefield",
    category: "Electricity & Lighting",
    officer: "Eng. Sunita Rao",
    instructions: "Transformer unit wiring inspection & breaker unit reset near ITPL Main Junction.",
    location: "Whitefield Main Road, ITPL Junction, Bengaluru",
    updatedAt: "Just now",
    hasPhotoProof: false,
  },
  {
    id: "WO-2026-000830",
    complaintId: "CS-2026-000535",
    provider: "Maintenance Squad",
    providerCompany: "Municipal Sanitation Squad",
    providerInitial: "M",
    providerColor: "bg-slate-500",
    providerRating: 4.5,
    providerSuccessRate: 94,
    providerActiveJobs: 2,
    providerAvgDays: 1.9,
    status: WorkStatus.COMPLETED,
    priority: PriorityLevel.LOW,
    scheduled: "Jul 14, 2026",
    deadline: "Jul 16, 2026",
    overdueDays: null,
    progressPct: 100,
    completedTasks: 8,
    totalTasks: 8,
    ward: "Ward 110 — Malleshwaram",
    category: "Parks & Open Spaces",
    officer: "Er. Kiran Bhat",
    instructions: "Prune fallen tree branches blocking pedestrian footway on Sampige Road.",
    location: "15th Cross, Sampige Road, Malleshwaram",
    updatedAt: "2 days ago",
    hasPhotoProof: true,
  },
];

export const WorkOrderListPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const summary = useWorkOrderDashboardSummary();
  const { user } = useAuth();

  /* ── Local State ─────────────────────────────────────────────────── */
  const [searchQuery, setSearchQuery]       = useState(searchParams.get("search") || "");
  const [activeChip, setActiveChip]         = useState(searchParams.get("chip") || "ALL");
  const [statusFilter, setStatusFilter]     = useState<string>(searchParams.get("status") || "");
  const [providerFilter, setProviderFilter] = useState<string>(searchParams.get("provider") || "");
  const [priorityFilter, setPriorityLevelFilter] = useState<string>(searchParams.get("priority") || "");
  const [overdueOnly, setOverdueOnly]       = useState<boolean>(searchParams.get("overdue") === "true");
  const [viewMode, setViewMode]             = useState<"table" | "card">("table");
  const [selectedIds, setSelectedIds]       = useState<string[]>([]);
  const [expandedWoId, setExpandedWoId]     = useState<string | null>(null);
  const [showInsightsPanel, setShowInsightsPanel] = useState<boolean>(false);
  const [currentPage, setCurrentPage]       = useState<number>(1);

  const { data: workOrdersData, isLoading } = useWorkOrders({
    workStatus: statusFilter as any || undefined,
    overdue: overdueOnly || undefined,
    page: currentPage,
    pageSize: 20,
  });

  /* Sync Quick Chips → Filters */
  const handleChipClick = (chipKey: string) => {
    setActiveChip(chipKey);
    setCurrentPage(1);

    if (chipKey === "ALL") {
      setStatusFilter("");
      setPriorityLevelFilter("");
      setOverdueOnly(false);
    } else if (chipKey === "ASSIGNED") {
      setStatusFilter(WorkStatus.SCHEDULED);
      setPriorityLevelFilter("");
      setOverdueOnly(false);
    } else if (chipKey === "IN_PROGRESS") {
      setStatusFilter(WorkStatus.IN_PROGRESS);
      setPriorityLevelFilter("");
      setOverdueOnly(false);
    } else if (chipKey === "PENDING") {
      setStatusFilter(WorkStatus.PENDING);
      setPriorityLevelFilter("");
      setOverdueOnly(false);
    } else if (chipKey === "VERIFICATION") {
      setStatusFilter("VERIFICATION");
      setPriorityLevelFilter("");
      setOverdueOnly(false);
    } else if (chipKey === "COMPLETED") {
      setStatusFilter(WorkStatus.COMPLETED);
      setPriorityLevelFilter("");
      setOverdueOnly(false);
    } else if (chipKey === "OVERDUE") {
      setStatusFilter("");
      setPriorityLevelFilter("");
      setOverdueOnly(true);
    } else if (chipKey === "HIGH_PRIORITY") {
      setStatusFilter("");
      setPriorityLevelFilter(PriorityLevel.HIGH);
      setOverdueOnly(false);
    }
  };

  /* Map API work orders to display shape */
  const filteredWorkOrders = useMemo(() => {
    const items = workOrdersData?.data ?? [];
    return items
      .filter((wo: any) => {
        if (providerFilter && !String(wo.providerName ?? "").toLowerCase().includes(providerFilter.toLowerCase())) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchId = String(wo.work_order_id ?? "").includes(q) || String(wo.docket_number ?? "").toLowerCase().includes(q);
          const matchProvider = String(wo.providerName ?? wo.provider_name ?? "").toLowerCase().includes(q);
          const matchCategory = String(wo.category ?? "").toLowerCase().includes(q);
          if (!matchId && !matchProvider && !matchCategory) return false;
        }
        return true;
      })
      .map((wo: any) => ({
        id: wo.docket_number ?? String(wo.work_order_id),
        complaintId: wo.docket_number ?? "-",
        provider: wo.providerName ?? wo.provider_name ?? "Unassigned",
        providerCompany: wo.providerName ?? wo.provider_name ?? "N/A",
        providerInitial: (wo.providerName ?? wo.provider_name ?? "?")[0]?.toUpperCase() ?? "?",
        providerColor: "bg-blue-500",
        providerRating: 4.5,
        providerSuccessRate: 90,
        providerActiveJobs: 1,
        providerAvgDays: 2,
        status: wo.work_status ?? wo.workStatus,
        priority: wo.priority ?? "MEDIUM",
        scheduled: wo.scheduled_date ?? wo.scheduledDate ?? "-",
        deadline: wo.completion_deadline ?? wo.completionDeadline ?? "-",
        overdueDays: wo.completion_deadline && new Date(wo.completion_deadline) < new Date() && wo.work_status !== "COMPLETED" ? 1 : null,
        progressPct: wo.work_status === "COMPLETED" ? 100 : wo.work_status === "IN_PROGRESS" ? 50 : 0,
        completedTasks: wo.work_status === "COMPLETED" ? 1 : 0,
        totalTasks: 1,
        ward: wo.location?.ward ?? wo.ward ?? "-",
        category: wo.category ?? "-",
        officer: "-",
        instructions: wo.instructions ?? "-",
        location: wo.location?.address ?? wo.location ?? "-",
        updatedAt: wo.updated_at ?? wo.updatedAt ?? "-",
        hasPhotoProof: false,
      }));
  }, [workOrdersData, providerFilter, searchQuery]);

  /* Reset Filters */
  const handleResetFilters = () => {
    setSearchQuery("");
    setActiveChip("ALL");
    setStatusFilter("");
    setProviderFilter("");
    setPriorityLevelFilter("");
    setOverdueOnly(false);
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

  /* KPI values */
  const kpiActive    = summary.data?.assigned        ?? 84;
  const kpiDueToday  = summary.data?.dueToday        ?? 12;
  const kpiOverdue   = summary.data?.overdue         ?? 5;
  const kpiCompleted = summary.data?.completedThisWeek ?? 142;

  return (
    <div className="space-y-6 pb-16 font-sans text-on-surface max-w-7xl mx-auto w-full">
      {/* ── 1. Strong Header ───────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-on-surface">
              Work Orders Command
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-extrabold text-xs border border-emerald-300 dark:border-emerald-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              {kpiActive} Active Dispatch Tasks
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
            activeChip === "ALL" && !overdueOnly
              ? "bg-blue-50/90 dark:bg-blue-950/60 border-blue-400 dark:border-blue-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-blue-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">TOTAL ACTIVE</span>
            <span className="material-symbols-outlined text-blue-600 text-[18px]">assignment</span>
          </div>
          <p className="text-2xl font-black text-on-surface">{kpiActive}</p>
          <p className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
            <span className="material-symbols-outlined text-[12px]">trending_up</span> 94% SLA On-Track
          </p>
        </div>

        {/* Due Today */}
        <div
          onClick={() => handleChipClick("IN_PROGRESS")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "IN_PROGRESS"
              ? "bg-indigo-50/90 dark:bg-indigo-950/60 border-indigo-400 dark:border-indigo-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-indigo-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">DUE TODAY</span>
            <span className="material-symbols-outlined text-indigo-600 text-[18px]">calendar_today</span>
          </div>
          <p className="text-2xl font-black text-indigo-600">{kpiDueToday}</p>
          <p className="text-[10px] font-bold text-indigo-600">Site inspections active</p>
        </div>

        {/* Overdue */}
        <div
          onClick={() => handleChipClick("OVERDUE")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            overdueOnly || activeChip === "OVERDUE"
              ? "bg-red-50/90 dark:bg-red-950/60 border-red-400 dark:border-red-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-red-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">OVERDUE SLA</span>
            <span className="material-symbols-outlined text-red-600 text-[18px] animate-pulse">warning</span>
          </div>
          <p className="text-2xl font-black text-red-600">{kpiOverdue}</p>
          <p className="text-[10px] font-bold text-red-600">Requires escalation</p>
        </div>

        {/* Completed Month */}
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
          <p className="text-2xl font-black text-emerald-600">{kpiCompleted}</p>
          <p className="text-[10px] font-bold text-emerald-600">Closed &amp; signed off</p>
        </div>

        {/* Avg Resolution Speed */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">AVG DISPATCH</span>
            <span className="material-symbols-outlined text-blue-500 text-[18px]">speed</span>
          </div>
          <p className="text-2xl font-black text-on-surface">1.8 Days</p>
          <p className="text-[10px] font-bold text-blue-600">-0.4d vs target SLA</p>
        </div>

        {/* Contractor Efficiency */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">CONTRACTOR RATIO</span>
            <span className="material-symbols-outlined text-purple-500 text-[18px]">workspace_premium</span>
          </div>
          <p className="text-2xl font-black text-purple-600">96.4%</p>
          <p className="text-[10px] font-bold text-purple-600">Top Team Beta (98%)</p>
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
              <p className="text-[10px] text-on-surface-variant uppercase">Top Performing Contractor</p>
              <p className="text-sm font-black text-emerald-600 dark:text-emerald-400">Team Beta (Civic Repairs Ltd)</p>
              <p className="text-[11px] text-on-surface-variant font-medium">98% Success Rate &bull; 1.4 Days Avg Resolution</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 space-y-1">
              <p className="text-[10px] text-on-surface-variant uppercase">Highest Workload Contractor</p>
              <p className="text-sm font-black text-amber-600 dark:text-amber-400">Team Alpha (Apex Infra)</p>
              <p className="text-[11px] text-on-surface-variant font-medium">5 Active Work Orders &bull; Heavy Queue</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 space-y-1">
              <p className="text-[10px] text-on-surface-variant uppercase">Zone SLA Compliance Index</p>
              <p className="text-sm font-black text-blue-600 dark:text-blue-400">94.2% On-Time Delivery</p>
              <p className="text-[11px] text-on-surface-variant font-medium">5 Overdue &bull; 12 Due Today</p>
            </div>
          </div>
        </div>
      )}

      {/* ── 3. Quick Filter Chips Bar ──────────────────────────────────── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs font-extrabold">
        <span className="text-[10px] text-on-surface-variant uppercase tracking-wider shrink-0 mr-1">
          Quick Queues:
        </span>
        {[
          { key: "ALL", label: "All Orders (84)" },
          { key: "IN_PROGRESS", label: "In Progress (41)" },
          { key: "PENDING", label: "Pending Triage (18)" },
          { key: "VERIFICATION", label: "Awaiting Verification (8)" },
          { key: "COMPLETED", label: "Completed (142)" },
          { key: "OVERDUE", label: "Overdue SLA (5)" },
          { key: "HIGH_PRIORITY", label: "High PriorityLevel" },
        ].map((chip) => {
          const isSelected = activeChip === chip.key && (chip.key !== "OVERDUE" || overdueOnly);
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => handleChipClick(chip.key)}
              className={`px-3.5 py-1.5 rounded-full whitespace-nowrap transition-all border ${
                isSelected
                  ? "bg-blue-600 text-white border-blue-600 shadow-xs scale-105"
                  : "bg-surface-container-low border-outline-variant/60 text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* ── 4. Grouped Search & Filter Toolbar ─────────────────────────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px] pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Work Order ID, Complaint ID, Provider, Officer, Ward..."
              className="w-full pl-10 pr-9 py-2.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface text-lg"
              >
                &times;
              </button>
            )}
          </div>

          {/* View Mode Toggle Switch */}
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

        {/* Dropdowns row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 pt-2 border-t border-outline-variant/30">
          {/* Status Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Statuses</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="PENDING">Pending</option>
            <option value="VERIFICATION">Awaiting Verification</option>
            <option value="COMPLETED">Completed</option>
          </select>

          {/* Provider Dropdown */}
          <select
            value={providerFilter}
            onChange={(e) => { setProviderFilter(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Contractors</option>
            <option value="Team Beta">Team Beta (Civic Repairs)</option>
            <option value="Team Alpha">Team Alpha (Apex Infra)</option>
            <option value="Team Gamma">Team Gamma (Municipal)</option>
            <option value="Maintenance Squad">Maintenance Squad</option>
            <option value="Rapid Response">Rapid Response</option>
          </select>

          {/* PriorityLevel Dropdown */}
          <select
            value={priorityFilter}
            onChange={(e) => { setPriorityLevelFilter(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Priorities</option>
            <option value="CRITICAL">Critical PriorityLevel</option>
            <option value="HIGH">High PriorityLevel</option>
            <option value="MEDIUM">Medium PriorityLevel</option>
            <option value="LOW">Low PriorityLevel</option>
          </select>

          {/* Overdue Only Toggle Button */}
          <button
            type="button"
            onClick={() => setOverdueOnly(!overdueOnly)}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold border transition-all flex items-center justify-center gap-1.5 ${
              overdueOnly
                ? "bg-red-600 text-white border-red-600 shadow-xs"
                : "bg-surface-container-low border-outline-variant/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">warning</span>
            Overdue Only
          </button>

          {/* Clear Filters Button */}
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-3 py-2 rounded-xl text-xs font-extrabold text-on-surface-variant hover:text-primary border border-outline-variant/60 bg-surface-container-low hover:bg-surface-container transition-colors flex items-center justify-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">restart_alt</span>
            Reset All
          </button>
        </div>
      </div>

      {/* ── 5. Bulk Action Bar (When Rows Selected) ─────────────────────── */}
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

      {/* ── 6. Work Orders Display (Table or Card View) ────────────────── */}
      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 bg-surface-container-low rounded-2xl" />
          ))}
        </div>
      ) : filteredWorkOrders.length === 0 ? (
        /* Empty State */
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
                  const isOverdue = wo.overdueDays !== null;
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
                              onClick={(e) => { e.stopPropagation(); navigate(`/work-orders/${wo.id}`); }}
                              className="font-mono font-extrabold text-blue-600 dark:text-blue-400 text-xs hover:underline block"
                            >
                              {wo.id}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); navigate(ROUTES.COMPLAINT_DETAIL.replace(":id", "1")); }}
                              className="font-mono font-bold text-[11px] text-on-surface-variant hover:underline block"
                            >
                              #{wo.complaintId}
                            </button>
                          </div>
                        </td>

                        {/* Provider */}
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-xl ${wo.providerColor} text-white font-extrabold text-xs flex items-center justify-center shrink-0`}>
                              {wo.providerInitial}
                            </div>
                            <div>
                              <p className="font-extrabold text-xs text-on-surface">{wo.provider}</p>
                              <p className="text-[10px] text-on-surface-variant font-medium">{wo.providerCompany}</p>
                            </div>
                          </div>
                        </td>

                        {/* Status & Progress */}
                        <td className="py-4 px-5">
                          <div className="space-y-1.5 max-w-[180px]">
                            <div className="flex items-center justify-between">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide ${
                                wo.status === WorkStatus.IN_PROGRESS ? "bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300" :
                                wo.status === WorkStatus.COMPLETED   ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300" :
                                wo.status === "VERIFICATION"        ? "bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300" :
                                "bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300"
                              }`}>
                                {wo.status.toString().replace(/_/g, " ")}
                              </span>
                              <span className="text-[10px] font-mono font-bold text-on-surface-variant">{wo.progressPct}%</span>
                            </div>

                            {/* Progress bar */}
                            <div className="w-full h-1.5 rounded-full bg-outline-variant/40 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  wo.status === WorkStatus.COMPLETED ? "bg-emerald-500" :
                                  wo.status === "VERIFICATION" ? "bg-purple-500" : "bg-blue-600"
                                }`}
                                style={{ width: `${wo.progressPct}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* PriorityLevel */}
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            wo.priority === PriorityLevel.CRITICAL ? "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300" :
                            wo.priority === PriorityLevel.HIGH     ? "bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300" :
                            "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300"
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${wo.priority === PriorityLevel.CRITICAL ? "bg-red-500 animate-ping" : "bg-current"}`} />
                            {wo.priority}
                          </span>
                        </td>

                        {/* Deadline & Overdue */}
                        <td className="py-4 px-4">
                          {isOverdue ? (
                            <div className="space-y-0.5">
                              <span className="px-2 py-0.5 rounded-md bg-red-600 text-white font-extrabold text-[10px] uppercase flex items-center gap-1 w-fit">
                                <span className="material-symbols-outlined text-[12px]">warning</span>
                                {wo.overdueDays}d Overdue
                              </span>
                              <p className="text-[10px] font-bold text-red-600 dark:text-red-400">{wo.deadline}</p>
                            </div>
                          ) : (
                            <p className="text-xs font-semibold text-on-surface-variant">{wo.deadline}</p>
                          )}
                        </td>

                        {/* Action */}
                        <td className="py-4 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/work-orders/${wo.id}`)}
                            className="border-outline-variant/60 text-primary font-bold text-xs h-8 px-3 rounded-xl hover:bg-surface-container"
                          >
                            {wo.status === WorkStatus.COMPLETED ? "Inspect" :
                             wo.status === "VERIFICATION" ? "Verify" :
                             isOverdue ? "Escalate" : "Monitor"}
                          </Button>
                        </td>
                      </tr>

                      {/* ── EXPANDABLE INLINE ACCORDION ────────────────── */}
                      {isExpanded && (
                        <tr className="bg-surface-container-lowest/90 dark:bg-slate-900/90 border-b border-outline-variant/40">
                          <td colSpan={7} className="p-5">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                              {/* Directives & Instructions */}
                              <div className="space-y-1 md:col-span-2">
                                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">SCOPE OF WORK DIRECTIVES</span>
                                <p className="text-body-sm font-semibold text-on-surface leading-relaxed">
                                  "{wo.instructions}"
                                </p>
                                <div className="flex flex-wrap items-center gap-4 pt-2 text-[11px] text-on-surface-variant font-medium">
                                  <span>Ward: <strong className="text-on-surface">{wo.ward}</strong></span>
                                  <span>Location: <strong className="text-on-surface">{wo.location}</strong></span>
                                  <span>Handling Officer: <strong className="text-on-surface">{wo.officer}</strong></span>
                                </div>
                              </div>

                              {/* Actions & Proof Status */}
                              <div className="bg-surface dark:bg-slate-800 p-4 rounded-2xl border border-outline-variant/60 space-y-3">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">FIELD PROOF STATUS</span>
                                  {wo.hasPhotoProof ? (
                                    <span className="px-2 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                                      Photo Uploaded
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 text-[10px] font-bold">
                                      Awaiting Site Photo
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-2 pt-1">
                                  <Button
                                    type="button"
                                    variant="primary"
                                    size="sm"
                                    onClick={() => navigate(`/work-orders/${wo.id}`)}
                                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex-1"
                                  >
                                    View Full Work Order
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => toast.info(`Contacting contractor: ${wo.providerCompany}`)}
                                    className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl"
                                  >
                                    Contact
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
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
            const isOverdue = wo.overdueDays !== null;
            return (
              <div
                key={wo.id}
                onClick={() => navigate(`/work-orders/${wo.id}`)}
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
                    <span className="text-on-surface font-mono">{wo.completedTasks} / {wo.totalTasks} Done</span>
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
                    onClick={(e) => { e.stopPropagation(); navigate(`/work-orders/${wo.id}`); }}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl px-4"
                  >
                    Open Ticket
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 7. Pagination Footer ───────────────────────────────────────── */}
      <div className="p-4 bg-surface rounded-3xl border border-outline-variant/60 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-bold">
        <span className="text-on-surface-variant">
          Showing <span className="font-extrabold text-on-surface">1–{filteredWorkOrders.length}</span> of{" "}
          <span className="font-extrabold text-on-surface">{filteredWorkOrders.length}</span> work orders
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className="w-8 h-8 rounded-xl border border-outline-variant/60 flex items-center justify-center text-on-surface-variant hover:bg-surface-container disabled:opacity-40"
          >
            ‹
          </button>
          {[1, 2, 3].map((p) => (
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
            onClick={() => setCurrentPage(Math.min(3, currentPage + 1))}
            className="w-8 h-8 rounded-xl border border-outline-variant/60 flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
};
