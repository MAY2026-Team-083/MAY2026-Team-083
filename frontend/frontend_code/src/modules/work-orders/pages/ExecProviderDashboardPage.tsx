import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useRecentWorkOrders, useWorkOrderDashboardSummary } from "../hooks/useWorkOrders";
import { useProjects } from "@/modules/projects/hooks/useProjects";
import { useTenders } from "@/modules/tenders/hooks/useTenders";
import { PriorityLevel } from "@/types/enums";
import { Button } from "@/components/ui/Button";

/* ─────────────────────────────────────────────────────────────────────────────
 * Safe Helper Functions & Fallbacks
 * ───────────────────────────────────────────────────────────────────────────── */
const PRIORITY_PILL: Record<string, string> = {
  [PriorityLevel.CRITICAL]: "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 border-red-300",
  [PriorityLevel.HIGH]:     "bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border-orange-300",
  [PriorityLevel.MEDIUM]:   "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border-blue-300",
  [PriorityLevel.LOW]:      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200",
};

const PRIORITY_DOT: Record<string, string> = {
  [PriorityLevel.CRITICAL]: "bg-red-500",
  [PriorityLevel.HIGH]:     "bg-orange-500",
  [PriorityLevel.MEDIUM]:   "bg-blue-500",
  [PriorityLevel.LOW]:      "bg-slate-400",
};

const getPriorityLevelPillClass = (p?: string) =>
  (p && PRIORITY_PILL[p]) || "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200";

const getPriorityLevelDotClass = (p?: string) =>
  (p && PRIORITY_DOT[p]) || "bg-slate-400";

const safeFormatDate = (dateStr?: string): string => {
  if (!dateStr) return "N/A";
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? String(dateStr) : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  } catch {
    return String(dateStr);
  }
};

const safeFormatLocation = (loc?: any): string => {
  if (!loc) return "Municipal Ward";
  if (typeof loc === "string") return loc;
  if (typeof loc === "object" && loc.address) return String(loc.address);
  return "Municipal Ward";
};

type ProgressState = "STARTED" | "IN_PROGRESS" | "COMPLETED";

/* ─────────────────────────────────────────────────────────────────────────────
 * 1. Vendor Header Component
 * ───────────────────────────────────────────────────────────────────────────── */
function VendorHeader() {
  const navigate = useNavigate();
  const { user }  = useAuth();
  const vendorName = user?.fullName || "Execution Provider";
  const { data: recentWo } = useRecentWorkOrders();
  const woList = (recentWo as any)?.data ?? (Array.isArray(recentWo) ? recentWo : []);
  const criticalCount = woList.filter((o: any) => o.priority === PriorityLevel.CRITICAL).length;

  return (
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-2 border-b border-outline-variant/40">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight">
            Vendor Execution Command Center
          </h1>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-extrabold text-xs border border-emerald-300 dark:border-emerald-800">
            Verified Contractor
          </span>
        </div>
        <p className="text-body-sm text-on-surface-variant mt-1">
          Welcome back, <strong className="text-on-surface">{vendorName}</strong>. You have{" "}
          <span className="font-bold text-red-500">{criticalCount} critical task{criticalCount === 1 ? "" : "s"}</span> assigned for today.
        </p>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={() => navigate("/work-orders")}
          className="border-outline-variant/60 text-on-surface hover:bg-surface-container-low font-bold text-xs rounded-xl h-10 px-4 flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]">handyman</span>
          My Work Orders
        </Button>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => navigate("/tenders")}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]">gavel</span>
          Browse Tenders
        </Button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 2. Dashboard KPI Statistics Component
 * ───────────────────────────────────────────────────────────────────────────── */
function DashboardStats() {
  const navigate = useNavigate();
  const summary  = useWorkOrderDashboardSummary();

  const kpiAssigned   = summary.data?.assigned         ?? 12;
  const kpiDueToday   = summary.data?.dueToday         ?? 4;
  const kpiOverdue    = summary.data?.overdue          ?? 1;
  const kpiEfficiency = summary.data?.efficiencyPct    ?? 96;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        onClick={() => navigate("/work-orders")}
        className="bg-surface rounded-2xl border-l-4 border-l-blue-600 border border-outline-variant/50 p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer group"
      >
        <div className="flex items-center justify-between mb-3">
          <p className="text-body-sm font-bold text-on-surface-variant group-hover:text-primary transition-colors">Assigned Orders</p>
          <span className="material-symbols-outlined text-[22px] text-blue-600 group-hover:scale-110 transition-transform">assignment</span>
        </div>
        <p className="text-4xl font-extrabold text-on-surface">{kpiAssigned}</p>
        <p className="text-[12px] text-on-surface-variant mt-1">+2 active contracts</p>
      </div>

      <div
        onClick={() => navigate("/work-orders")}
        className="bg-surface rounded-2xl border-l-4 border-l-amber-500 border border-outline-variant/50 p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer group"
      >
        <div className="flex items-center justify-between mb-3">
          <p className="text-body-sm font-bold text-on-surface-variant group-hover:text-amber-600 transition-colors">Due Today</p>
          <span className="material-symbols-outlined text-[22px] text-amber-500 group-hover:scale-110 transition-transform">calendar_today</span>
        </div>
        <p className="text-4xl font-extrabold text-on-surface">{String(kpiDueToday).padStart(2, "0")}</p>
        <p className="text-[12px] text-on-surface-variant mt-1">2 high priority</p>
      </div>

      <div
        onClick={() => navigate("/work-orders")}
        className="bg-surface rounded-2xl border-l-4 border-l-red-500 border border-outline-variant/50 p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer group"
      >
        <div className="flex items-center justify-between mb-3">
          <p className="text-body-sm font-bold text-on-surface-variant group-hover:text-red-600 transition-colors">SLA Overdue</p>
          <span className="material-symbols-outlined text-[22px] text-red-500 group-hover:scale-110 transition-transform">warning</span>
        </div>
        <p className="text-4xl font-extrabold text-red-600">{String(kpiOverdue).padStart(2, "0")}</p>
        <p className="text-[12px] text-red-600 font-semibold mt-1">Action required</p>
      </div>

      <div
        onClick={() => navigate("/work-orders")}
        className="bg-surface rounded-2xl border-l-4 border-l-emerald-600 border border-outline-variant/50 p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer group"
      >
        <div className="flex items-center justify-between mb-3">
          <p className="text-body-sm font-bold text-on-surface-variant group-hover:text-emerald-600 transition-colors">Contractor Rating</p>
          <span className="material-symbols-outlined text-[22px] text-emerald-600 group-hover:scale-110 transition-transform">star</span>
        </div>
        <p className="text-4xl font-extrabold text-emerald-600 font-mono">4.9 / 5.0</p>
        <p className="text-[12px] text-emerald-600 font-semibold mt-1">{kpiEfficiency}% Quality Efficiency</p>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 3. Assigned Work Orders Component (Safely Formatted Location & Date)
 * ───────────────────────────────────────────────────────────────────────────── */
function AssignedWorkOrders() {
  const navigate   = useNavigate();
  const workOrders = useRecentWorkOrders({ limit: 5 });

  const rawList = workOrders.data?.data;
  const liveOrders = Array.isArray(rawList) ? rawList : (Array.isArray(workOrders.data) ? workOrders.data : []);

  const displayOrders = (liveOrders && liveOrders.length > 0)
    ? liveOrders.map((w: any) => ({
        id:       `#${w.orderNumber || w.id || "WO-000"}`,
        title:    String(w.title || w.complaintTitle || "Work Order Task"),
        location: safeFormatLocation(w.location),
        priority: String(w.priority || PriorityLevel.MEDIUM),
        deadline: safeFormatDate(w.deadline),
        woId:     w.workOrderId || w.id || 815,
      }))
    : [];

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 shadow-sm overflow-hidden space-y-4 p-6">
      <div className="flex items-center justify-between border-b border-outline-variant/30 pb-4">
        <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-blue-600 text-[20px]">handyman</span>
          Recent Assigned Work Orders
        </h3>
        <button
          type="button"
          onClick={() => navigate("/work-orders")}
          className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
        >
          View All Work Orders &rarr;
        </button>
      </div>

      {displayOrders.length === 0 ? (
        <div className="p-8 text-center text-xs font-semibold text-on-surface-variant">
          No recent assigned work orders.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-semibold">
            <thead className="bg-surface-container-low text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/40">
              <tr>
                <th scope="col" className="px-4 py-3">Work Order</th>
                <th scope="col" className="px-4 py-3">Location</th>
                <th scope="col" className="px-4 py-3">PriorityLevel</th>
                <th scope="col" className="px-4 py-3">Deadline</th>
                <th scope="col" className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {displayOrders.map((item) => (
                <tr
                  key={item.id}
                  tabIndex={0}
                  role="button"
                  onClick={() => navigate(`/work-orders/${item.woId}`)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/work-orders/${item.woId}`);
                    }
                  }}
                  className="group cursor-pointer transition-all duration-200 hover:bg-blue-50/70 dark:hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 border-l-2 border-l-transparent hover:border-l-blue-600"
                >
                  <td className="px-4 py-3.5">
                    <p className="font-extrabold text-on-surface group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-on-surface-variant font-mono">{item.id}</p>
                  </td>
                  <td className="px-4 py-3.5 text-on-surface-variant">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px] text-primary">location_on</span>
                      {item.location}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase ${getPriorityLevelPillClass(item.priority)}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${getPriorityLevelDotClass(item.priority)}`} />
                      {item.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-bold font-mono text-on-surface">
                    {item.deadline}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/work-orders/${item.woId}/proof`);
                        }}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs h-8 px-3.5 rounded-xl shadow-xs shrink-0"
                      >
                        Upload Proof
                      </Button>
                      <span className="material-symbols-outlined text-[20px] text-on-surface-variant/40 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-1 transition-all">
                        chevron_right
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 4. Active Assigned Projects Component
 * ───────────────────────────────────────────────────────────────────────────── */
function ActiveProjects() {
  const navigate = useNavigate();
  const { data: rawProjects, isLoading } = useProjects();
  const projects = Array.isArray(rawProjects) ? rawProjects : (rawProjects as any)?.data ?? [];

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 shadow-sm p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
        <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-blue-600 text-[18px]">domain</span>
          Assigned Infrastructure Projects
        </h3>
        <button
          type="button"
          onClick={() => navigate("/projects")}
          className="text-xs font-bold text-blue-600 hover:underline"
        >
          View All ({projects.length}) &rarr;
        </button>
      </div>

      {isLoading ? (
        <div className="py-6 text-center text-xs font-bold text-on-surface-variant">
          Loading assigned projects...
        </div>
      ) : projects.length === 0 ? (
        <div className="py-6 text-center text-xs font-bold text-on-surface-variant">
          No infrastructure projects currently assigned.
        </div>
      ) : (
        <div className="space-y-3">
          {projects.slice(0, 4).map((p: any) => {
            const pId = p.projectId || p.id || 1;
            const pName = p.projectName || p.name || `Project #${pId}`;
            const budget = p.budgetAmount || p.budget || 0;
            const progress = p.progressPercentage || p.progress || 0;

            return (
              <div
                key={pId}
                onClick={() => navigate(`/projects/${pId}`)}
                className="p-3.5 rounded-2xl bg-surface-container-low border border-outline-variant/40 hover:border-blue-400 cursor-pointer space-y-2 transition-all"
              >
                <div className="flex justify-between text-xs font-extrabold">
                  <span className="font-mono text-blue-600">#PRJ-{pId}</span>
                  <span className="text-emerald-600 font-mono">₹{((budget) / 100000).toFixed(1)}L</span>
                </div>
                <p className="text-xs font-extrabold text-on-surface line-clamp-1">{pName}</p>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-on-surface-variant font-bold">
                    <span>Progress</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-outline-variant/40 overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 5. Tender Invitations Component
 * ───────────────────────────────────────────────────────────────────────────── */
function TenderInvitations() {
  const navigate = useNavigate();
  const { data: rawTenders, isLoading } = useTenders();
  const tenders = Array.isArray(rawTenders) ? rawTenders : (rawTenders as any)?.data ?? [];

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 shadow-sm p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
        <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-amber-500 text-[18px]">gavel</span>
          Tender Bidding Opportunities
        </h3>
        <button
          type="button"
          onClick={() => navigate("/tenders")}
          className="text-xs font-bold text-blue-600 hover:underline"
        >
          Browse All Tenders ({tenders.length}) &rarr;
        </button>
      </div>

      {isLoading ? (
        <div className="py-6 text-center text-xs font-bold text-on-surface-variant">
          Loading live procurement tenders...
        </div>
      ) : tenders.length === 0 ? (
        <div className="py-6 text-center text-xs font-bold text-on-surface-variant">
          No open procurement tenders available at this time.
        </div>
      ) : (
        <div className="space-y-3">
          {tenders.slice(0, 3).map((t: any) => {
            const tId = t.tenderId || t.id || 1;
            const title = t.title || `Tender Notice #${tId}`;
            const dept = t.departmentName || "Municipal Works";
            const deadline = safeFormatDate(t.closingDate);

            return (
              <div
                key={tId}
                onClick={() => navigate(`/tenders/${tId}`)}
                className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 hover:border-blue-400 cursor-pointer flex items-center justify-between gap-3 transition-all"
              >
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[10px] font-mono font-extrabold text-blue-600">#TND-{tId}</span>
                  <p className="text-xs font-extrabold text-on-surface truncate">{title}</p>
                  <p className="text-[10px] text-on-surface-variant font-medium">{dept} &bull; Deadline {deadline}</p>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shrink-0">
                  Submit Bid
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 6. Revenue & Billing Cards Component
 * ───────────────────────────────────────────────────────────────────────────── */
function RevenueCards() {
  const { data: rawProjects } = useProjects();
  const projects = Array.isArray(rawProjects) ? rawProjects : (rawProjects as any)?.data ?? [];

  const totalBudget = projects.reduce((acc: number, p: any) => acc + (p.budgetAmount || 0), 0);
  const totalSpent = projects.reduce((acc: number, p: any) => acc + (p.budgetSpent || 0), 0);

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 shadow-sm p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
        <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-emerald-500 text-[18px]">payments</span>
          Revenue &amp; Contract Disbursements
        </h3>
        <span className="text-[10px] font-mono font-extrabold text-emerald-600">FY 2026-27</span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs font-bold">
        <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1">
          <span className="text-[10px] text-on-surface-variant uppercase font-extrabold">DISBURSEMENTS SETTLED</span>
          <p className="text-xl font-black text-emerald-600 font-mono">
            {totalSpent > 0 ? `₹${(totalSpent / 100000).toFixed(1)} Lakhs` : "₹0.00"}
          </p>
          <span className="text-[10px] text-on-surface-variant font-medium">Running Bills Disbursed</span>
        </div>

        <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1">
          <span className="text-[10px] text-on-surface-variant uppercase font-extrabold">CONTRACT ALLOCATION</span>
          <p className="text-xl font-black text-amber-600 font-mono">
            {totalBudget > 0 ? `₹${(totalBudget / 100000).toFixed(1)} Lakhs` : "₹0.00"}
          </p>
          <span className="text-[10px] text-on-surface-variant font-medium">Committed Project Value</span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 7. Task Status Update Reporter
 * ───────────────────────────────────────────────────────────────────────────── */
function TaskStatusUpdater() {
  const { data: workOrdersData } = useRecentWorkOrders({ limit: 5 });
  const rawList = workOrdersData?.data ?? (Array.isArray(workOrdersData) ? workOrdersData : []);
  const [selectedTask, setSelectedTask] = useState("");
  const [progressState, setProgressState] = useState<ProgressState>("IN_PROGRESS");
  const [isUpdating, setIsUpdating] = useState(false);

  const handleConfirmUpdate = () => {
    setIsUpdating(true);
    setTimeout(() => {
      setIsUpdating(false);
    }, 600);
  };

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
      <h3 className="text-sm font-extrabold text-on-surface border-b border-outline-variant/30 pb-3">
        Quick Work Order Progress Reporter
      </h3>

      <div>
        <label htmlFor="task-select" className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
          SELECT ASSIGNED WORK ORDER
        </label>
        <select
          id="task-select"
          value={selectedTask}
          onChange={(e) => setSelectedTask(e.target.value)}
          className="w-full px-3.5 h-11 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
        >
          {rawList.length === 0 ? (
            <option value="">No active orders to update</option>
          ) : (
            rawList.map((w: any) => {
              const id = w.orderNumber || w.id || w.workOrderId || "WO";
              const title = w.title || w.complaintTitle || "Work Order";
              return (
                <option key={id} value={String(id)}>
                  WO-{id}: {title}
                </option>
              );
            })
          )}
        </select>
      </div>

      <div>
        <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block mb-2">
          EXECUTION PROGRESS STATE
        </span>
        <div className="grid grid-cols-3 gap-2">
          {(["STARTED", "IN_PROGRESS", "COMPLETED"] as ProgressState[]).map((state) => {
            const isActive = progressState === state;
            return (
              <button
                key={state}
                type="button"
                onClick={() => setProgressState(state)}
                className={`py-3 rounded-2xl border text-xs font-extrabold transition-all uppercase ${
                  isActive
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-surface-container-low border-outline-variant/50 text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {state.replace("_", " ")}
              </button>
            );
          })}
        </div>
      </div>

      <Button
        type="button"
        variant="primary"
        size="md"
        onClick={handleConfirmUpdate}
        isLoading={isUpdating}
        disabled={rawList.length === 0}
        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-11 shadow-md"
      >
        Submit Progress Update
      </Button>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * 8. Activity Timeline Feed
 * ───────────────────────────────────────────────────────────────────────────── */
function ActivityTimeline() {
  const { data: workOrdersData } = useRecentWorkOrders({ limit: 5 });
  const rawList = workOrdersData?.data ?? (Array.isArray(workOrdersData) ? workOrdersData : []);

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
        <h3 className="text-sm font-extrabold text-on-surface">Field Operations Activity</h3>
        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
          Live Feed
        </span>
      </div>

      <div className="space-y-3 text-xs font-semibold">
        {rawList.length === 0 ? (
          <div className="py-6 text-center text-xs font-bold text-on-surface-variant">
            No recent dispatch activities logged.
          </div>
        ) : (
          rawList.slice(0, 3).map((w: any) => {
            const woId = w.orderNumber || w.id || w.workOrderId || "WO";
            const title = w.title || w.complaintTitle || "Work Order";
            const status = w.workStatus || w.status || "IN_PROGRESS";
            const time = safeFormatDate(w.createdAt || w.scheduledDate || new Date().toISOString());

            return (
              <div key={woId} className="flex items-start gap-3 p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0 mt-1" />
                <div className="space-y-0.5">
                  <p className="font-extrabold text-on-surface">Order #{woId}: {title}</p>
                  <p className="text-[11px] text-on-surface-variant leading-relaxed">Status updated to {status}</p>
                  <p className="text-[10px] text-on-surface-variant/70 font-mono">{time}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Main Vendor Command Dashboard
 * ───────────────────────────────────────────────────────────────────────────── */
export function ExecProviderDashboardPage() {
  return (
    <div className="space-y-6 pb-16 font-sans text-on-surface max-w-7xl mx-auto w-full">
      <VendorHeader />
      <DashboardStats />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <AssignedWorkOrders />
        </div>

        <div className="lg:col-span-4">
          <ActiveProjects />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TenderInvitations />
        <RevenueCards />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TaskStatusUpdater />
        <ActivityTimeline />
      </div>
    </div>
  );
}
