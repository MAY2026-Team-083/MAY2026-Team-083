import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useRecentWorkOrders, useWorkOrderDashboardSummary } from "../hooks/useWorkOrders";
import { ROUTES } from "@/config/routes";
import { Priority } from "@/types/enums";
import { Button } from "@/components/ui/Button";

// ─── Static activity feed (until backend activity endpoint is wired) ──────────
const ACTIVITY_FEED = [
  { id: 1, type: "update",  actor: "Contractor J. Doe",  message: "Completed inspection at Sector 4 Drain.",     time: "14 mins ago",  dot: "bg-blue-600"   },
  { id: 2, type: "alert",   actor: "System Alert",        message: "Before/After photos uploaded for Order #CS-7742.", time: "1 hour ago",   dot: "bg-sky-400"    },
  { id: 3, type: "report",  actor: "Eng. Patel",          message: "Reported \"Blocked Access\" at Park North Gate.", time: "2 hours ago",  dot: "bg-red-600"    },
];
// TODO: Connect engineer activity feed endpoint.

// ─── Static active work orders fallback (until API is wired) ─────────────────
const MOCK_ACTIVE_ORDERS = [
  { id: "CS-8821", title: "Park Maintenance",    subTitle: "Central Park North", location: "Sector 14, Main Gate",     priority: Priority.CRITICAL, deadline: "Today, 4:00 PM" },
  { id: "CS-9012", title: "Drainage Repair",     subTitle: "Monsoon Prep",       location: "MG Road Intersection",     priority: Priority.HIGH,     deadline: "Tomorrow"       },
  { id: "CS-7742", title: "Street Light Fix",    subTitle: "Safety Initiative",  location: "Old Town Heights",          priority: Priority.MEDIUM,   deadline: "24 Oct 2026"    },
];

const PRIORITY_PILL: Record<Priority, string> = {
  [Priority.CRITICAL]: "bg-red-100 text-red-700 border-red-300",
  [Priority.HIGH]:     "bg-orange-100 text-orange-700 border-orange-300",
  [Priority.MEDIUM]:   "bg-blue-100 text-blue-700 border-blue-300",
  [Priority.LOW]:      "bg-slate-100 text-slate-600 border-slate-200",
};

const PRIORITY_DOT: Record<Priority, string> = {
  [Priority.CRITICAL]: "bg-red-500",
  [Priority.HIGH]:     "bg-orange-500",
  [Priority.MEDIUM]:   "bg-blue-500",
  [Priority.LOW]:      "bg-slate-400",
};

type ProgressState = "STARTED" | "IN_PROGRESS" | "COMPLETED";

export function ExecProviderDashboardPage() {
  const navigate    = useNavigate();
  const { user }    = useAuth();
  const summary     = useWorkOrderDashboardSummary();
  const workOrders  = useRecentWorkOrders({ limit: 5 });

  const [selectedTask,    setSelectedTask]    = useState("CS-8821: Central Park Maintenance");
  const [progressState,   setProgressState]   = useState<ProgressState>("IN_PROGRESS");
  const [isUpdating,      setIsUpdating]      = useState(false);

  const engineerName    = user?.fullName ?? "R. Sharma";
  const criticalCount   = MOCK_ACTIVE_ORDERS.filter((o) => o.priority === Priority.CRITICAL).length;

  const kpiAssigned   = summary.data?.assigned         ?? 12;
  const kpiDueToday   = summary.data?.dueToday         ?? 4;
  const kpiOverdue    = summary.data?.overdue          ?? 1;
  const kpiCompleted  = summary.data?.completedThisWeek ?? 28;
  const kpiEfficiency = summary.data?.efficiencyPct    ?? 84;

  const handleConfirmUpdate = () => {
    setIsUpdating(true);
    // TODO: Connect status update mutation endpoint.
    setTimeout(() => { setIsUpdating(false); }, 800);
  };

  const liveOrders = workOrders.data?.data ?? [];
  const displayOrders = liveOrders.length > 0 ? liveOrders : null;

  return (
    <div className="space-y-6 pb-12">

      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Execution Dashboard
          </h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            Welcome back, Engineer. You have{" "}
            <span className="font-bold text-on-surface">{criticalCount} critical</span> tasks for today.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={() => navigate(ROUTES.WORK_ORDER_LIST)}
          className="h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md flex items-center gap-1.5 shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          Log New Activity
        </Button>
      </div>

      {/* ── KPI Cards Row ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Assigned Orders */}
        <div className="bg-surface rounded-2xl border-l-4 border-l-blue-600 border border-outline-variant/50 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <p className="text-body-sm font-bold text-on-surface-variant">Assigned Orders</p>
            <span className="material-symbols-outlined text-[22px] text-blue-600">assignment</span>
          </div>
          <p className="text-4xl font-extrabold text-on-surface">{kpiAssigned}</p>
          <p className="text-[12px] text-on-surface-variant mt-1">+2 since yesterday</p>
        </div>

        {/* Due Today */}
        <div className="bg-surface rounded-2xl border-l-4 border-l-blue-500 border border-outline-variant/50 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <p className="text-body-sm font-bold text-on-surface-variant">Due Today</p>
            <span className="material-symbols-outlined text-[22px] text-blue-500">calendar_today</span>
          </div>
          <p className="text-4xl font-extrabold text-on-surface">{String(kpiDueToday).padStart(2, "0")}</p>
          <p className="text-[12px] text-on-surface-variant mt-1">2 high priority</p>
        </div>

        {/* Overdue */}
        <div className="bg-surface rounded-2xl border-l-4 border-l-red-500 border border-outline-variant/50 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <p className="text-body-sm font-bold text-on-surface-variant">Overdue</p>
            <span className="material-symbols-outlined text-[22px] text-red-500">warning</span>
          </div>
          <p className="text-4xl font-extrabold text-red-600">{String(kpiOverdue).padStart(2, "0")}</p>
          <p className="text-[12px] text-red-600 font-semibold mt-1">Action required</p>
        </div>

        {/* Completed This Week */}
        <div className="bg-surface rounded-2xl border-l-4 border-l-amber-500 border border-outline-variant/50 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <p className="text-body-sm font-bold text-on-surface-variant">Completed (Week)</p>
            <span className="material-symbols-outlined text-[22px] text-amber-500">check_circle</span>
          </div>
          <p className="text-4xl font-extrabold text-on-surface">{kpiCompleted}</p>
          <p className="text-[12px] text-on-surface-variant mt-1">{kpiEfficiency}% efficiency rate</p>
        </div>
      </div>

      {/* ── Active Work Orders + Live Map ────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start">

        {/* Active Work Orders Table */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-outline-variant/30 flex items-center justify-between">
            <h3 className="text-title-md font-bold text-on-surface">Active Work Orders</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="px-3 py-1.5 text-body-sm font-semibold border border-outline-variant/60 rounded-lg text-on-surface hover:bg-surface-container-low transition-colors"
              >
                Filter
              </button>
              <button
                type="button"
                className="px-3 py-1.5 text-body-sm font-semibold border border-outline-variant/60 rounded-lg text-on-surface hover:bg-surface-container-low transition-colors"
              >
                Sort
              </button>
            </div>
          </div>

          <table className="w-full text-left text-body-sm" aria-label="Active work orders">
            <thead className="bg-surface-container-low/50">
              <tr>
                <th scope="col" className="px-5 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Order Detail</th>
                <th scope="col" className="px-5 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Location</th>
                <th scope="col" className="px-5 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Priority</th>
                <th scope="col" className="px-5 py-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Deadline</th>
                <th scope="col" className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {(displayOrders
                ? displayOrders.map((w) => ({
                    id:       `#${w.orderNumber}`,
                    title:    w.title,
                    subTitle: "",
                    location: w.location,
                    priority: w.priority,
                    deadline: new Date(w.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
                    woId:     w.workOrderId,
                  }))
                : MOCK_ACTIVE_ORDERS.map((o) => ({ ...o, woId: o.id }))
              ).map((item) => (
                <tr key={item.id} className="hover:bg-surface-container-low/40 transition-colors">
                  <td className="px-5 py-4">
                    <p className="font-bold text-on-surface leading-snug">{item.title}</p>
                    <p className="text-[12px] text-on-surface-variant mt-0.5">
                      ID: {item.id}
                      {item.subTitle && <> • {item.subTitle}</>}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5 text-on-surface-variant">
                      <span className="material-symbols-outlined text-[16px] text-primary">location_on</span>
                      <span className="text-body-sm">{item.location}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-bold uppercase ${PRIORITY_PILL[item.priority as Priority]}`}>
                      <span className={`w-2 h-2 rounded-full ${PRIORITY_DOT[item.priority as Priority]}`} />
                      {item.priority}
                    </span>
                  </td>
                  <td className={`px-5 py-4 font-bold ${item.priority === Priority.CRITICAL ? "text-red-600" : "text-on-surface"}`}>
                    {item.deadline}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => navigate(`/work-orders/${item.woId}`)}
                      className="text-primary font-bold text-body-sm hover:underline"
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Live Map Panel */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-outline-variant/30 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <p className="text-body-sm font-bold text-on-surface">Real-time Locations</p>
          </div>

          {/* Map Simulation */}
          <div className="relative min-h-[300px] bg-[#e8eedc]">
            {/* Grid overlay */}
            <div className="absolute inset-0 bg-[radial-gradient(#94a3b850_1px,transparent_1px)] [background-size:18px_18px]" />

            {/* Road lines simulation */}
            <div className="absolute top-1/3 left-0 right-0 h-px bg-white/70" />
            <div className="absolute top-2/3 left-0 right-0 h-px bg-white/70" />
            <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/70" />
            <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/70" />

            {/* Map location pins */}
            <div className="absolute top-1/4 left-1/3 -translate-x-1/2 -translate-y-1/2">
              <div className="w-6 h-6 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-md ring-2 ring-white">H</div>
            </div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <div className="w-6 h-6 rounded-full bg-blue-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-md ring-2 ring-white">H</div>
            </div>
            <div className="absolute top-3/4 left-2/3 -translate-x-1/2 -translate-y-1/2">
              <div className="w-6 h-6 rounded-full bg-blue-700 text-white text-[10px] font-extrabold flex items-center justify-center shadow-md ring-2 ring-white">★</div>
            </div>

            {/* City name label */}
            <div className="absolute top-6 right-4 text-right">
              <p className="text-[13px] font-extrabold text-slate-700 leading-tight">Delhi</p>
              <p className="text-[11px] text-slate-500 font-semibold">दिल्ली</p>
            </div>
            {/* TODO: Connect live GIS tracking. */}
          </div>

          <button
            type="button"
            onClick={() => navigate(ROUTES.WORK_ORDER_BATCHES)}
            className="w-full px-4 py-3 text-body-sm font-bold text-primary border-t border-outline-variant/30 hover:bg-surface-container-low transition-colors text-center flex items-center justify-center gap-1.5"
          >
            Expand Map View
            <span className="material-symbols-outlined text-[16px]">open_in_full</span>
          </button>
        </div>
      </div>

      {/* ── Quick Status Update + Team Activity ─────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Quick Status Update */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
          <h3 className="text-title-md font-bold text-on-surface">Quick Status Update</h3>

          {/* Task Selector */}
          <div>
            <label htmlFor="task-select" className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest block mb-1.5">
              SELECT TASK
            </label>
            <div className="relative">
              <select
                id="task-select"
                value={selectedTask}
                onChange={(e) => setSelectedTask(e.target.value)}
                className="w-full px-3 pr-9 h-11 text-body-md bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary appearance-none"
              >
                <option value="CS-8821: Central Park Maintenance">CS-8821: Central Park Maintenance</option>
                <option value="CS-9012: Drainage Repair">CS-9012: Drainage Repair</option>
                <option value="CS-7742: Street Light Fix">CS-7742: Street Light Fix</option>
              </select>
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none">
                expand_more
              </span>
            </div>
          </div>

          {/* Progress State Buttons */}
          <div>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-2">
              NEW PROGRESS STATE
            </p>
            <div className="grid grid-cols-3 gap-3">
              {(["STARTED", "IN_PROGRESS", "COMPLETED"] as ProgressState[]).map((state) => {
                const isActive = progressState === state;
                const icons: Record<ProgressState, string> = {
                  STARTED:     "play_circle",
                  IN_PROGRESS: "pending",
                  COMPLETED:   "check_circle",
                };
                return (
                  <button
                    key={state}
                    type="button"
                    onClick={() => setProgressState(state)}
                    className={`flex flex-col items-center gap-2 py-4 rounded-xl border-2 font-bold text-[11px] uppercase tracking-wide transition-all ${
                      isActive
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-outline-variant/50 text-on-surface-variant hover:border-blue-400 hover:bg-blue-50/30"
                    }`}
                    aria-pressed={isActive}
                  >
                    <span className="material-symbols-outlined text-[22px]">{icons[state]}</span>
                    {state.replace("_", " ")}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Confirm Update Button */}
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleConfirmUpdate}
            isLoading={isUpdating}
            className="w-full h-12 border-outline-variant/60 font-bold rounded-xl text-on-surface text-base hover:bg-surface-container-low"
          >
            Confirm Update
          </Button>
        </div>

        {/* Today's Team Activity */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-title-md font-bold text-on-surface">Today's Team Activity</h3>
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">
              Live Feed
            </span>
          </div>

          <div className="space-y-4">
            {ACTIVITY_FEED.map((item, i) => (
              <div key={item.id} className="flex items-start gap-3">
                {/* Dot indicator */}
                <div className="flex flex-col items-center shrink-0 mt-0.5">
                  <div className={`w-3 h-3 rounded-full ${item.dot} ring-2 ring-surface`} />
                  {i < ACTIVITY_FEED.length - 1 && (
                    <div className="w-0.5 h-8 bg-outline-variant/30 mt-1" />
                  )}
                </div>

                <div className="flex-1 min-w-0 pb-1">
                  <p className="text-body-sm font-bold text-on-surface">{item.actor}</p>
                  <p className="text-[12px] text-on-surface-variant leading-snug mt-0.5">{item.message}</p>
                  <p className="text-[11px] text-on-surface-variant/60 mt-1 font-semibold">{item.time}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Load more */}
          <button
            type="button"
            className="w-full text-center text-body-sm font-bold text-primary hover:underline pt-2 border-t border-outline-variant/30"
          >
            View Full Activity Log
          </button>
        </div>
      </div>

      {/* ── Floating Chat Button ─────────────────────────────────────────── */}
      <div className="fixed bottom-8 right-8 z-20">
        <button
          type="button"
          aria-label="Open team chat"
          className="w-12 h-12 rounded-full bg-blue-600 text-white shadow-xl flex items-center justify-center hover:bg-blue-700 transition-all"
          onClick={() => {/* TODO: Connect notification service. */}}
        >
          <span className="material-symbols-outlined text-[22px]">chat</span>
        </button>
      </div>

      {/* ── Engineer Identity Footer ─────────────────────────────────────── */}
      <div className="flex items-center gap-3 pt-4 border-t border-outline-variant/30">
        <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-extrabold text-sm shrink-0">
          {engineerName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
        </div>
        <div>
          <p className="text-body-sm font-bold text-on-surface">{engineerName}</p>
          <p className="text-[12px] text-on-surface-variant">Lead Engineer</p>
        </div>
      </div>
    </div>
  );
}
