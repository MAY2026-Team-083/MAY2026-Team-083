import React from "react";
import { Link } from "react-router-dom";
import { WorkOrder } from "../types";
import { Badge } from "@/components/ui/Badge";
import { PriorityIndicator } from "@/components/complaint/PriorityIndicator";

export interface WorkOrderCardProps {
  workOrder: WorkOrder;
  to?: string;
}

export const WorkOrderCard: React.FC<WorkOrderCardProps> = ({
  workOrder,
  to = `/work-orders/${workOrder.id}`,
}) => {
  return (
    <Link
      to={to}
      className="block p-5 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm hover:shadow-md hover:border-primary/40 transition-all space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold text-primary uppercase tracking-wider">
          {workOrder.orderNumber || `WO-${workOrder.id}`}
        </span>
        <div className="flex items-center gap-2">
          {workOrder.priority && <PriorityIndicator priority={workOrder.priority} />}
          <Badge variant="outline">
            {workOrder.status}
          </Badge>
        </div>
      </div>

      <h3 className="text-title-sm font-bold text-on-surface line-clamp-1">
        {workOrder.complaintTitle || workOrder.title || `Work Order #${workOrder.id}`}
      </h3>

      {workOrder.departmentName && (
        <p className="text-body-xs text-on-surface-variant font-medium">{workOrder.departmentName}</p>
      )}

      <div className="flex items-center justify-between text-[11px] text-on-surface-variant pt-2 border-t border-outline-variant/30">
        <span>Scheduled: {workOrder.scheduledDate ? new Date(workOrder.scheduledDate).toLocaleDateString() : "Pending"}</span>
        <span className="font-semibold text-error">Deadline: {workOrder.deadline ? new Date(workOrder.deadline).toLocaleDateString() : "N/A"}</span>
      </div>
    </Link>
  );
};
