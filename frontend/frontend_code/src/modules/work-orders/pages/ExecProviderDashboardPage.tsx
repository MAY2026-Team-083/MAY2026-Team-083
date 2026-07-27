import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/page/PageHeader";
import { StatCard } from "@/components/page/StatCard";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PriorityIndicator } from "@/modules/complaints/components/PriorityIndicator";
import { LoadingSpinner } from "@/components/feedback/LoadingSpinner";
import { EmptyState } from "@/components/feedback/EmptyState";
import { WorkOrderStatusBadge } from "../components/WorkOrderStatusBadge";
import { useAuth } from "@/context/AuthContext";
import { useRecentWorkOrders, useWorkOrderDashboardSummary } from "../hooks/useWorkOrders";
import { ROUTES } from "@/config/routes";
import { formatDate } from "@/lib/utils";

export function ExecProviderDashboardPage() {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const summary    = useWorkOrderDashboardSummary();
  const workOrders = useRecentWorkOrders({ limit: 5 });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Execution Dashboard"
        subtitle={`Welcome back, ${user?.fullName ?? "Engineer"}. Here are your active work orders.`}
        actions={
          <Button variant="primary" onClick={() => navigate(ROUTES.WORK_ORDER_LIST)}>
            <span className="material-symbols-outlined icon-md">add_circle</span>
            Log New Activity
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard icon="assignment"    label="Assigned Orders"     value={summary.data?.assigned ?? "–"}          tone="primary" />
        <StatCard icon="calendar_today" label="Due Today"          value={summary.data?.dueToday ?? "–"}          tone="blue" />
        <StatCard icon="warning"       label="Overdue"             value={summary.data?.overdue ?? "–"}           trend={summary.data && summary.data.overdue > 0 ? "Action required" : undefined} tone="red" />
        <StatCard icon="check_circle"  label="Completed (Week)"    value={summary.data?.completedThisWeek ?? "–"} trend={summary.data ? `${summary.data.efficiencyPct}% efficiency rate` : undefined} tone="orange" />
      </div>

      <Card className="overflow-hidden">
        <div className="p-6 border-b border-outline-variant flex justify-between items-center">
          <h3 className="text-title-md font-bold text-on-surface">Active Work Orders</h3>
          <button className="text-primary text-label-md hover:underline" onClick={() => navigate(ROUTES.WORK_ORDER_LIST)}>
            View All
          </button>
        </div>

        {workOrders.isLoading && <LoadingSpinner />}

        {workOrders.data && workOrders.data.data.length === 0 && (
          <EmptyState title="No work orders assigned" description="New work orders assigned to you will show up here." />
        )}

        {workOrders.data && workOrders.data.data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-surface-container-low">
                <tr>
                  <th className="px-6 py-3 text-label-md text-on-surface-variant uppercase">Order Detail</th>
                  <th className="px-6 py-3 text-label-md text-on-surface-variant uppercase">Location</th>
                  <th className="px-6 py-3 text-label-md text-on-surface-variant uppercase">Priority</th>
                  <th className="px-6 py-3 text-label-md text-on-surface-variant uppercase">Deadline</th>
                  <th className="px-6 py-3 text-label-md text-on-surface-variant uppercase">Status</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {workOrders.data.data.map((w) => (
                  <tr
                    key={w.workOrderId}
                    className="hover:bg-surface-bright transition-colors cursor-pointer group"
                    onClick={() => navigate(`/work-orders/${w.workOrderId}`)}
                  >
                    <td className="px-6 py-4">
                      <p className="text-body-md font-semibold text-on-surface">{w.title}</p>
                      <p className="text-body-sm text-on-surface-variant">#{w.orderNumber}</p>
                    </td>
                    <td className="px-6 py-4 text-body-sm text-on-surface-variant">{w.location}</td>
                    <td className="px-6 py-4"><PriorityIndicator priority={w.priority} /></td>
                    <td className="px-6 py-4 text-body-sm text-on-surface-variant">{formatDate(w.deadline)}</td>
                    <td className="px-6 py-4"><WorkOrderStatusBadge status={w.status} /></td>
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
