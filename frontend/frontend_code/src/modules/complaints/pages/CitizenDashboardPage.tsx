import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/page/PageHeader";
import { StatCard } from "@/components/page/StatCard";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ComplaintStatusBadge } from "@/modules/complaints/components/ComplaintStatusBadge";
import { LoadingSpinner } from "@/components/feedback/LoadingSpinner";
import { EmptyState } from "@/components/feedback/EmptyState";
import { useAuth } from "@/context/AuthContext";
import { useComplaintDashboardSummary, useRecentComplaints } from "../hooks/useComplaints";
import { ROUTES } from "@/config/routes";
import { timeAgo } from "@/lib/utils";

const CATEGORY_ICONS: Record<string, string> = {
  "Broken Streetlight":  "light_mode",
  "Water leakage":       "water_drop",
  "Garbage Pileup":      "delete",
  "Sewage Leak":         "water_damage",
  "Street Light Outage": "light_mode",
  "Illegal Dumping":     "delete",
};

export function CitizenDashboardPage() {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const summary    = useComplaintDashboardSummary();
  const complaints = useRecentComplaints({ limit: 5 });

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.fullName.split(" ")[0] ?? "Citizen"}`}
        subtitle="Here is the current status of your neighborhood reports."
        actions={
          <Button variant="primary" onClick={() => navigate(ROUTES.SUBMIT_COMPLAINT)}>
            <span className="material-symbols-outlined icon-md">add_circle</span>
            Submit New Complaint
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard icon="assignment"   label="Total Complaints" value={summary.data?.total ?? "–"}      trend={summary.data ? `+${summary.data.newThisMonth} this month` : undefined} tone="primary" />
        <StatCard icon="check_circle" label="Resolved"         value={summary.data?.resolved ?? "–"}   trend={summary.data ? `${summary.data.resolutionRatePct}% Success` : undefined} tone="green" />
        <StatCard icon="sync"         label="In Progress"      value={summary.data?.inProgress ?? "–"} trend={summary.data ? `Average ${summary.data.avgResolutionDays} days` : undefined} tone="blue" />
        <StatCard icon="schedule"     label="Pending"          value={summary.data?.pending ?? "–"}    trend={summary.data && summary.data.pending > 0 ? "Action Required" : undefined} tone="orange" />
      </div>

      <Card className="overflow-hidden">
        <div className="p-6 border-b border-outline-variant flex justify-between items-center">
          <h3 className="text-title-md font-bold text-on-surface">Recent Complaints</h3>
          <button
            className="text-primary text-label-md hover:underline"
            onClick={() => navigate(ROUTES.COMPLAINT_LIST)}
          >
            View All History
          </button>
        </div>

        {complaints.isLoading && <div className="p-6"><LoadingSpinner /></div>}

        {complaints.data && complaints.data.data.length === 0 && (
          <EmptyState title="No complaints yet" description="Complaints you submit will show up here." />
        )}

        {complaints.data && complaints.data.data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-surface-container-low">
                <tr>
                  <th className="px-6 py-3 text-label-md text-on-surface-variant uppercase">Type</th>
                  <th className="px-6 py-3 text-label-md text-on-surface-variant uppercase">Location</th>
                  <th className="px-6 py-3 text-label-md text-on-surface-variant uppercase">Status</th>
                  <th className="px-6 py-3 text-label-md text-on-surface-variant uppercase">Last Update</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {complaints.data.data.map((c) => (
                  <tr
                    key={c.complaintId}
                    className="hover:bg-surface-bright transition-colors cursor-pointer group"
                    onClick={() => navigate(`/complaints/${c.complaintId}`)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined icon-md text-on-surface-variant">
                          {CATEGORY_ICONS[c.category] ?? "assignment"}
                        </span>
                        <span className="text-body-md font-medium text-on-surface">{c.category}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-body-sm text-on-surface-variant">{c.location}</td>
                    <td className="px-6 py-4"><ComplaintStatusBadge status={c.status} /></td>
                    <td className="px-6 py-4 text-body-sm text-on-surface-variant">{timeAgo(c.updatedAt)}</td>
                    <td className="px-6 py-4 text-right">
                      <span className="material-symbols-outlined icon-md opacity-0 group-hover:opacity-100 transition-opacity text-primary">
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
  );
}
