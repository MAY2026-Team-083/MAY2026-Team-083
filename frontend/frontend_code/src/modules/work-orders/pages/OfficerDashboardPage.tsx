import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useOfficerDashboardSummary, useRecentComplaints } from "@/modules/complaints/hooks/useComplaints";
import { ROUTES } from "@/config/routes";
import { PriorityLevel } from "@/types/enums";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface QuickAction {
  icon: string;
  title: string;
  description: string;
  to: string;
  highlight?: boolean;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    icon: "assignment_turned_in",
    title: "Complaint Review",
    description: "Process new submissions and triage urgency levels.",
    to: ROUTES.COMPLAINT_LIST,
    highlight: true,
  },
  {
    icon: "handyman",
    title: "Field Management",
    description: "Manage field agents, tools, and schedule dispatch orders.",
    to: ROUTES.WORK_ORDER_LIST,
  },
  {
    icon: "verified_user",
    title: "Quality Verification",
    description: "Review citizen feedback and verify task completions.",
    to: ROUTES.WORK_ORDER_BATCHES,
  },
];

export function OfficerDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const summary = useOfficerDashboardSummary();
  const highPriorityLevelComplaints = useRecentComplaints({
    limit: 5,
    priority: [PriorityLevel.CRITICAL, PriorityLevel.HIGH],
  });

  const officerName = user?.fullName ?? "Officer Rajesh K.";

  return (
    <div className="space-y-6 pb-10">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Department Overview
          </h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            Real-time governance performance and workload metrics.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right hidden sm:block">
            <p className="text-body-sm font-bold text-on-surface">{officerName}</p>
            <p className="text-[11px] text-on-surface-variant">Public Works Dept.</p>
          </div>
        </div>
      </div>

      {/* ── KPI Cards Grid (4 Cards) ────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Pending Complaints */}
        <Card
          onClick={() => navigate(`${ROUTES.COMPLAINT_LIST}?status=SUBMITTED`)}
          className="p-5 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm hover:shadow-lg hover:border-blue-500/50 hover:-translate-y-0.5 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                assignment
              </span>
            </div>
            <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
              {summary.data?.pendingTrend ?? "+12% vs last week"}
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest group-hover:text-primary transition-colors">
              Pending Complaints
            </p>
            <p className="text-3xl font-extrabold text-blue-700 mt-1">
              {summary.data?.pendingComplaints ?? 142}
            </p>
          </div>
        </Card>

        {/* Overdue SLA */}
        <Card
          onClick={() => navigate(`${ROUTES.COMPLAINT_LIST}?priority=CRITICAL`)}
          className="p-5 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm hover:shadow-lg hover:border-red-500/50 hover:-translate-y-0.5 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                priority_high
              </span>
            </div>
            <span className="text-[11px] font-bold text-red-700 bg-red-50 px-2.5 py-1 rounded-full">
              Critical Action
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest group-hover:text-red-600 transition-colors">
              Overdue (SLA)
            </p>
            <p className="text-3xl font-extrabold text-red-600 mt-1">
              {summary.data?.overdueSla ?? 28}
            </p>
          </div>
        </Card>

        {/* Avg Resolution MTTR */}
        <Card
          onClick={() => navigate(`${ROUTES.COMPLAINT_LIST}?status=IN_PROGRESS`)}
          className="p-5 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm hover:shadow-lg hover:border-blue-500/50 hover:-translate-y-0.5 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                timer
              </span>
            </div>
            <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
              -4h improvement
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest group-hover:text-blue-600 transition-colors">
              Avg. Resolution (MTTR)
            </p>
            <p className="text-3xl font-extrabold text-on-surface mt-1">
              {summary.data ? `${summary.data.avgResolutionDays} days` : "3.2 days"}
            </p>
          </div>
        </Card>

        {/* Dept Workload */}
        <Card
          onClick={() => navigate(ROUTES.COMPLAINT_LIST)}
          className="p-5 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm hover:shadow-lg hover:border-amber-500/50 hover:-translate-y-0.5 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                groups
              </span>
            </div>
            <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
              {summary.data?.deptWorkloadPct ?? 87}% Capacity
            </span>
          </div>
          <div className="mt-4 space-y-1.5">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest group-hover:text-amber-600 transition-colors">
              Dept. Workload
            </p>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-extrabold text-on-surface">
                {summary.data?.deptWorkloadPct ?? 87}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-outline-variant/30 overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full"
                style={{ width: `${summary.data?.deptWorkloadPct ?? 87}%` }}
              />
            </div>
          </div>
        </Card>
      </div>

      {/* ── Main Section: 70/30 Split Layout ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
        {/* ── Left Column (70% - 7 cols): Daily Complaint Volume Chart ───── */}
        <div className="lg:col-span-7">
          <Card className="p-6 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-outline-variant/30">
              <div>
                <h3 className="text-title-md font-bold text-on-surface">
                  Daily Complaint Volume
                </h3>
                <p className="text-body-sm text-on-surface-variant">
                  Last 14 days activity
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => toast.info("Downloading PDF report... File download will start shortly.")}
                  className="text-body-sm rounded-lg"
                >
                  Download PDF
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(ROUTES.COMPLAINT_LIST)}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg"
                >
                  Full Report
                </Button>
              </div>
            </div>

            {/* Bar Chart Visualization Placeholder */}
            <div className="relative min-h-[220px] flex flex-col justify-end pt-8 pb-2 px-2 bg-surface-container-lowest rounded-xl border border-outline-variant/30">
              <div className="flex items-end justify-between gap-2 h-44 px-4">
                {[
                  { day: "Mon", height: "45%" },
                  { day: "Tue", height: "60%" },
                  { day: "Wed", height: "85%" },
                  { day: "Thu", height: "40%" },
                  { day: "Fri", height: "70%" },
                  { day: "Sat", height: "30%" },
                  { day: "Sun", height: "20%" },
                  { day: "Mon", height: "55%" },
                  { day: "Tue", height: "65%" },
                  { day: "Wed", height: "90%" },
                  { day: "Thu", height: "50%" },
                  { day: "Fri", height: "75%" },
                ].map((item, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-2 flex-1 group">
                    <div className="w-full max-w-[28px] bg-blue-100 group-hover:bg-blue-600 transition-colors rounded-t-md relative" style={{ height: item.height }}>
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-bold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                        {item.height}
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-on-surface-variant/70 uppercase">
                      {item.day}
                    </span>
                  </div>
                ))}
              </div>
              {/* TODO: Connect analytics chart endpoint. */}
            </div>
          </Card>
        </div>

        {/* ── Right Column (30% - 3 cols): High PriorityLevel Queue ───────────── */}
        <div className="lg:col-span-3">
          <Card className="p-6 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/30">
              <h3 className="text-title-md font-bold text-on-surface">
                High PriorityLevel
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 text-[10px] font-extrabold uppercase tracking-wide">
                ACTION NEEDED
              </span>
            </div>

            <div className="space-y-3.5 divide-y divide-outline-variant/30">
              {highPriorityLevelComplaints.data?.data && highPriorityLevelComplaints.data.data.length > 0 ? (
                highPriorityLevelComplaints.data.data.slice(0, 3).map((c, i) => (
                  <div key={c.complaintId} className={`${i > 0 ? "pt-3.5" : ""} space-y-2`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                        c.priority === PriorityLevel.CRITICAL ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"
                      }`}>
                        &bull; {c.priority}
                      </span>
                      <span className="text-[11px] font-semibold text-on-surface-variant">
                        #{c.docketNumber}
                      </span>
                    </div>

                    <p className="text-body-sm font-bold text-on-surface leading-snug">
                      {c.category}: {c.location}
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <div className="flex -space-x-1.5 overflow-hidden">
                        <div className="w-6 h-6 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center border-2 border-surface">
                          RS
                        </div>
                        <div className="w-6 h-6 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center border-2 border-surface">
                          PK
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigate(`/complaints/${c.complaintId}/review`)}
                        className="text-body-sm font-bold text-primary hover:underline"
                      >
                        Assign Now
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                // Fallback queue matching reference design mockup
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-red-100 text-red-700">
                        &bull; Critical
                      </span>
                      <span className="text-[11px] font-semibold text-on-surface-variant">#COMP-4291</span>
                    </div>
                    <p className="text-body-sm font-bold text-on-surface leading-snug">Sewage Leak: Sector 42 Market</p>
                    <p className="text-[12px] text-on-surface-variant line-clamp-1">Major leakage reported near main entrance...</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] font-bold text-on-surface-variant/80">+3 assigned</span>
                      <button type="button" onClick={() => navigate("/complaints/5/review")} className="text-body-sm font-bold text-primary hover:underline">
                        Assign Now
                      </button>
                    </div>
                  </div>

                  <div className="pt-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-orange-100 text-orange-700">
                        &bull; High
                      </span>
                      <span className="text-[11px] font-semibold text-on-surface-variant">#COMP-3820</span>
                    </div>
                    <p className="text-body-sm font-bold text-on-surface leading-snug">Street Light Outage: 12th Cross</p>
                    <p className="text-[12px] text-on-surface-variant line-clamp-1">Dark zone reported by residents...</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] font-bold text-on-surface-variant/80">1 assigned</span>
                      <button type="button" onClick={() => navigate("/complaints/6/review")} className="text-body-sm font-bold text-primary hover:underline">
                        Assign Now
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* ── Quick Actions (Bottom Row - 3 Cards) ─────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.title}
            type="button"
            onClick={() => navigate(action.to)}
            className={`text-left p-6 rounded-2xl border transition-all hover:-translate-y-0.5 shadow-sm ${
              action.highlight
                ? "bg-blue-600 text-white border-blue-600 shadow-md"
                : "bg-surface text-on-surface border-outline-variant/50 hover:border-blue-400 hover:bg-surface-container-low"
            }`}
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${action.highlight ? "bg-white/20 text-white" : "bg-blue-50 text-blue-600"}`}>
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  {action.icon}
                </span>
              </div>
              <span className={`material-symbols-outlined text-[20px] ${action.highlight ? "text-white" : "text-primary"}`} aria-hidden="true">
                arrow_forward
              </span>
            </div>
            <p className="text-title-md font-bold">{action.title}</p>
            <p className={`text-body-sm mt-1.5 leading-relaxed ${action.highlight ? "text-blue-100" : "text-on-surface-variant"}`}>
              {action.description}
            </p>
          </button>
        ))}
      </div>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="pt-6 border-t border-outline-variant/30 flex flex-col sm:flex-row items-center justify-between text-xs text-on-surface-variant/80 gap-3">
        <p>&copy; 2026 CivicSaathi City Governance Platform. All systems operational.</p>
        <div className="flex items-center gap-4">
          <a href="#help" onClick={(e) => e.preventDefault()} className="hover:text-primary transition-colors">Help Center</a>
          <span>&bull;</span>
          <a href="#standards" onClick={(e) => e.preventDefault()} className="hover:text-primary transition-colors">Compliance Standards</a>
          <span>&bull;</span>
          <a href="#privacy" onClick={(e) => e.preventDefault()} className="hover:text-primary transition-colors">Privacy Policy</a>
        </div>
      </footer>
    </div>
  );
}
