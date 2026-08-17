import React from "react";
import { Card } from "@/components/ui";
import { WorkOrder } from "../types";

export const WorkOrderAssignment: React.FC<{ workOrder: WorkOrder }> = ({ workOrder }) => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4 text-on-surface">Assignment Details</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <span className="text-sm text-on-surface-variant block mb-1">Department</span>
          <span className="text-on-surface">{workOrder.departmentName}</span>
        </div>
        <div>
          <span className="text-sm text-on-surface-variant block mb-1">Assigned Worker</span>
          <span className="text-on-surface">{workOrder.workerName}</span>
        </div>
        <div>
          <span className="text-sm text-on-surface-variant block mb-1">Assigned Officer</span>
          <span className="text-on-surface">{workOrder.officerName || "Unassigned"}</span>
        </div>
        <div>
          <span className="text-sm text-on-surface-variant block mb-1">Scheduled Date</span>
          <span className="text-on-surface">
            {workOrder.scheduledDate ? new Date(workOrder.scheduledDate).toLocaleDateString() : "Not Scheduled"}
          </span>
        </div>
        <div>
          <span className="text-sm text-on-surface-variant block mb-1">Deadline</span>
          <span className="text-on-surface">
            {workOrder.deadline || workOrder.completionDeadline
              ? new Date(workOrder.deadline || workOrder.completionDeadline || "").toLocaleDateString()
              : "No Deadline"}
          </span>
        </div>
      </div>
    </Card>
  );
};
