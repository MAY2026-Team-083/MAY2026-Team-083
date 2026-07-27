import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useComplaintDashboardSummary, useRecentComplaints } from "@/modules/complaints/hooks/useComplaints";
import { ROUTES } from "@/config/routes";
import { timeAgo } from "@/lib/utils";
import { ComplaintStatus } from "@/types/enums";

import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ComplaintStatusBadge } from "@/modules/complaints/components/ComplaintStatusBadge";
import { LoadingSpinner } from "@/components/feedback/LoadingSpinner";
import { EmptyState } from "@/components/feedback/EmptyState";

import { ActiveComplaintCard } from "@/modules/dashboard/components/ActiveComplaintCard";
import { RecentUpdatesPanel } from "@/modules/dashboard/components/RecentUpdatesPanel";
import { WardInfoCard } from "@/modules/dashboard/components/WardInfoCard";

const CATEGORY_ICONS: Record<string, string> = {
  "Broken Streetlight":  "light_mode",
  "Water leakage":       "water_drop",
  "Garbage Pileup":      "delete",
  "Pot-hole repair":     "build",
  "Sewage Leak":         "water_damage",
  "Street Light Outage": "light_mode",
  "Illegal Dumping":     "delete",
};

export function CitizenDashboardPage() {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const summary    = useComplaintDashboardSummary();
  const complaints = useRecentComplaints({ limit: 5 });

  // Find active complaint for top tracker, or fallback to mock active complaint
  const activeComplaint =
    complaints.data?.data.find(
      (c) =>
        c.status === ComplaintStatus.IN_PROGRESS ||
        c.status === ComplaintStatus.SUBMITTED ||
        c.status === ComplaintStatus.ASSIGNED
    ) ?? complaints.data?.data[0];

  const firstName = user?.fullName.split(" ")[0] ?? "Arjun";

  return (
    <div className="space-y-6 pb-10">
      {/* ── Welcome Header ─────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Welcome back, {firstName}
          </h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            Here is the current status of your neighborhood reports.
          </p>
        </div>

        <Button
          variant="primary"
          size="lg"
          onClick={() => navigate(ROUTES.SUBMIT_COMPLAINT)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md h-11 px-6 rounded-xl flex items-center justify-center gap-2.5 shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add_circle
          </span>
          Submit New Complaint
        </Button>
      </div>

      {/* ── Statistics Cards Grid ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Complaints */}
        <Card className="p-5 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                assignment
              </span>
            </div>
            <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
              +{summary.data?.newThisMonth ?? 2} this month
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
              TOTAL COMPLAINTS
            </p>
            <p className="text-3xl font-extrabold text-on-surface mt-1">
              {summary.data?.total ?? 12}
            </p>
          </div>
        </Card>

        {/* Resolved */}
        <Card className="p-5 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                check_circle
              </span>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              {summary.data?.resolutionRatePct ?? 80}% Success
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
              RESOLVED
            </p>
            <p className="text-3xl font-extrabold text-on-surface mt-1">
              {String(summary.data?.resolved ?? 8).padStart(2, "0")}
            </p>
          </div>
        </Card>

        {/* In Progress */}
        <Card className="p-5 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                sync
              </span>
            </div>
            <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
              Average {summary.data?.avgResolutionDays ?? 3} days
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
              IN PROGRESS
            </p>
            <p className="text-3xl font-extrabold text-on-surface mt-1">
              {String(summary.data?.inProgress ?? 3).padStart(2, "0")}
            </p>
          </div>
        </Card>

        {/* Pending */}
        <Card className="p-5 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                schedule
              </span>
            </div>
            <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
              Action Required
            </span>
          </div>
          <div className="mt-4">
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
              PENDING
            </p>
            <p className="text-3xl font-extrabold text-on-surface mt-1">
              {String(summary.data?.pending ?? 1).padStart(2, "0")}
            </p>
          </div>
        </Card>
      </div>

      {/* ── Main Section: 70/30 Split Layout ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
        {/* ── Left Column (70% - 7 cols) ────────────────────────────────── */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active Complaint Status Card */}
          <ActiveComplaintCard
            docketNumber={activeComplaint?.docketNumber}
            title={activeComplaint ? `${activeComplaint.category} on ${activeComplaint.location}` : undefined}
            location={activeComplaint?.location ? `Reported near ${activeComplaint.location}` : undefined}
            status={activeComplaint?.status}
          />

          {/* Recent Complaints Table */}
          <Card className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-outline-variant/40 flex items-center justify-between">
              <h3 className="text-title-md font-bold text-on-surface">Recent Complaints</h3>
              <button
                type="button"
                onClick={() => navigate(ROUTES.COMPLAINT_LIST)}
                className="text-body-sm font-semibold text-primary hover:underline transition-colors"
              >
                View All History
              </button>
            </div>

            {complaints.isLoading && (
              <div className="p-8 flex justify-center">
                <LoadingSpinner />
              </div>
            )}

            {complaints.data && complaints.data.data.length === 0 && (
              <EmptyState
                title="No complaints yet"
                description="Complaints you submit will show up here."
              />
            )}

            {complaints.data && complaints.data.data.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-surface-container-low border-b border-outline-variant/30">
                    <tr>
                      <th className="px-6 py-3.5 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-6 py-3.5 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                        Location
                      </th>
                      <th className="px-6 py-3.5 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3.5 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                        Last Update
                      </th>
                      <th className="px-4 py-3.5" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30">
                    {complaints.data.data.slice(0, 5).map((c) => (
                      <tr
                        key={c.complaintId}
                        onClick={() => navigate(`/complaints/${c.complaintId}`)}
                        className="hover:bg-surface-container-low/60 transition-colors cursor-pointer group"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-surface-container-high text-on-surface-variant flex items-center justify-center shrink-0">
                              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                {CATEGORY_ICONS[c.category] ?? "assignment"}
                              </span>
                            </div>
                            <span className="text-body-sm font-bold text-on-surface">
                              {c.category}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-body-sm text-on-surface-variant">
                          {c.location}
                        </td>
                        <td className="px-6 py-4">
                          <ComplaintStatusBadge status={c.status} />
                        </td>
                        <td className="px-6 py-4 text-body-sm text-on-surface-variant/80">
                          {timeAgo(c.updatedAt)}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <span
                            className="material-symbols-outlined text-[20px] text-on-surface-variant/40 group-hover:text-primary transition-colors"
                            aria-hidden="true"
                          >
                            chevron_right
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* ── Right Column (30% - 3 cols) ───────────────────────────────── */}
        <div className="lg:col-span-3 space-y-6">
          {/* Recent Updates Panel */}
          <RecentUpdatesPanel />

          {/* Ward Information Card */}
          <WardInfoCard />
        </div>
      </div>
    </div>
  );
}
