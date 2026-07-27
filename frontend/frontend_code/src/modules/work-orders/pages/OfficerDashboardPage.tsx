import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/page/PageHeader";
import { StatCard } from "@/components/page/StatCard";
import { Card } from "@/components/ui/Card";
import { ComplaintStatusBadge } from "@/modules/complaints/components/ComplaintStatusBadge";
import { PriorityIndicator } from "@/modules/complaints/components/PriorityIndicator";
import { LoadingSpinner } from "@/components/feedback/LoadingSpinner";
import { EmptyState } from "@/components/feedback/EmptyState";
import { WorkOrderStatusBadge } from "../components/WorkOrderStatusBadge";
import { useOfficerDashboardSummary, useRecentComplaints } from "@/modules/complaints/hooks/useComplaints";
import { useRecentWorkOrders } from "../hooks/useWorkOrders";
import { ROUTES } from "@/config/routes";
import { Priority } from "@/types/enums";
import { formatDate } from "@/lib/utils";

interface QuickAction {
  icon:        string;
  title:       string;
  description: string;
  to:          string;
  highlight?:  boolean;
}

const QUICK_ACTIONS: QuickAction[] = [
  { icon: "fact_check",  title: "Complaint Review",   description: "Process new submissions and triage urgency levels.", to: ROUTES.COMPLAINT_LIST, highlight: true },
  { icon: "engineering", title: "Field Management",   description: "Manage field agents, tools, and schedule dispatch orders.", to: ROUTES.WORK_ORDER_LIST },
  { icon: "verified",    title: "Quality Verification", description: "Review citizen feedback and verify task completions.", to: ROUTES.WORK_ORDER_LIST },
];

export function OfficerDashboardPage() {
  const navigate    = useNavigate();
  const summary     = useOfficerDashboardSummary();
  const complaints  = useRecentComplaints({ limit: 5, priority: [Priority.CRITICAL, Priority.HIGH] });
  const workOrders  = useRecentWorkOrders({ limit: 5 });

  return (
    <div className="space-y-6">
      <PageHeader title="Department Overview" subtitle="Real-time governance performance and workload metrics." />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard icon="calendar_month" label="Pending Complaints" value={summary.data?.pendingComplaints ?? "–"} trend={summary.data?.pendingTrend} tone="primary" />
        <StatCard icon="priority_high"  label="Overdue (SLA)"      value={summary.data?.overdueSla ?? "–"}        trend="Critical Action" tone="red" />
        <StatCard icon="timer"          label="Avg. Resolution"    value={summary.data ? `${summary.data.avgResolutionDays}d` : "–"} trend={summary.data ? "-4h improvement" : undefined} tone="blue" />
        <StatCard icon="groups"         label="Dept. Workload"     value={summary.data ? `${summary.data.deptWorkloadPct}%` : "–"} trend={summary.data ? `${summary.data.deptWorkloadPct}% Capacity` : undefined} tone="orange" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.title}
            onClick={() => navigate(action.to)}
            className={`text-left p-6 rounded-md border transition-all hover:-translate-y-0.5 ${
              action.highlight
                ? "bg-primary text-on-primary border-primary shadow-hover"
                : "bg-surface-container-lowest text-on-surface border-outline-variant shadow-card hover:shadow-hover"
            }`}
          >
            <div className="flex justify-between items-start mb-4">
              <span className="material-symbols-outlined icon-lg">{action.icon}</span>
              <span className="material-symbols-outlined icon-md">arrow_forward</span>
            </div>
            <p className="text-title-md font-bold">{action.title}</p>
            <p className={`text-body-sm mt-1 ${action.highlight ? "opacity-90" : "text-on-surface-variant"}`}>
              {action.description}
            </p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="overflow-hidden">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center">
            <h3 className="text-title-md font-bold text-on-surface">Recent Complaints</h3>
            <button className="text-primary text-label-md hover:underline" onClick={() => navigate(ROUTES.COMPLAINT_LIST)}>
              View All
            </button>
          </div>
          {complaints.isLoading && <LoadingSpinner />}
          {complaints.data && complaints.data.data.length === 0 && (
            <EmptyState title="No high-priority complaints" description="You're all caught up." />
          )}
          {complaints.data && complaints.data.data.length > 0 && (
            <ul className="divide-y divide-outline-variant">
              {complaints.data.data.map((c) => (
                <li
                  key={c.complaintId}
                  className="p-4 hover:bg-surface-bright transition-colors cursor-pointer"
                  onClick={() => navigate(`/complaints/${c.complaintId}/review`)}
                >
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <PriorityIndicator priority={c.priority} />
                        <span className="text-label-md text-on-surface-variant">#{c.docketNumber}</span>
                      </div>
                      <p className="text-body-md font-semibold text-on-surface">{c.category}</p>
                      <p className="text-body-sm text-on-surface-variant">{c.location}</p>
                    </div>
                    <ComplaintStatusBadge status={c.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="p-6 border-b border-outline-variant flex justify-between items-center">
            <h3 className="text-title-md font-bold text-on-surface">Recent Work Orders</h3>
            <button className="text-primary text-label-md hover:underline" onClick={() => navigate(ROUTES.WORK_ORDER_LIST)}>
              View All
            </button>
          </div>
          {workOrders.isLoading && <LoadingSpinner />}
          {workOrders.data && workOrders.data.data.length === 0 && (
            <EmptyState title="No active work orders" description="Dispatch a crew from Field Management to get started." />
          )}
          {workOrders.data && workOrders.data.data.length > 0 && (
            <ul className="divide-y divide-outline-variant">
              {workOrders.data.data.map((w) => (
                <li
                  key={w.workOrderId}
                  className="p-4 hover:bg-surface-bright transition-colors cursor-pointer"
                  onClick={() => navigate(`/work-orders/${w.workOrderId}`)}
                >
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <PriorityIndicator priority={w.priority} />
                        <span className="text-label-md text-on-surface-variant">#{w.orderNumber}</span>
                      </div>
                      <p className="text-body-md font-semibold text-on-surface">{w.title}</p>
                      <p className="text-body-sm text-on-surface-variant">{w.location} · Due {formatDate(w.deadline)}</p>
                    </div>
                    <WorkOrderStatusBadge status={w.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
