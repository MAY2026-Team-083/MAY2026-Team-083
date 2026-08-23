import React from "react";
import { useNavigate } from "react-router-dom";
import { Badge, Button } from "@/components/ui";
import { WorkOrder } from "../types";
import { PriorityLevel } from "@/types/enums";

interface Props {
  workOrders: WorkOrder[];
}

export const WorkOrderTable: React.FC<Props> = ({ workOrders }) => {
  const navigate = useNavigate();

  const getPriorityColor = (priority: PriorityLevel) => {
    switch (priority) {
      case PriorityLevel.CRITICAL: return "bg-red-500 text-white";
      case PriorityLevel.HIGH: return "bg-orange-500 text-white";
      case PriorityLevel.MEDIUM: return "bg-yellow-500 text-black";
      case PriorityLevel.LOW: return "bg-green-500 text-white";
      default: return "bg-gray-500 text-white";
    }
  };

  if (!workOrders.length) {
    return (
      <div className="p-8 text-center border rounded-lg bg-surface mt-4">
        <h3 className="text-xl font-medium">No work orders found.</h3>
        <p className="text-on-surface-variant mt-2">Try adjusting your filters.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto border rounded-lg bg-surface">
      <table className="min-w-full text-left text-sm whitespace-nowrap">
        <thead className="bg-surface-variant border-b">
          <tr>
            <th className="px-6 py-4 font-medium text-on-surface">ID</th>
            <th className="px-6 py-4 font-medium text-on-surface">Complaint</th>
            <th className="px-6 py-4 font-medium text-on-surface">Department</th>
            <th className="px-6 py-4 font-medium text-on-surface">Priority</th>
            <th className="px-6 py-4 font-medium text-on-surface">Status</th>
            <th className="px-6 py-4 font-medium text-on-surface">Deadline</th>
            <th className="px-6 py-4 font-medium text-on-surface">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {workOrders.map((wo) => (
            <tr key={wo.id} className="hover:bg-surface-variant/50 transition-colors">
              <td className="px-6 py-4">{wo.id}</td>
              <td className="px-6 py-4">
                <div className="font-medium">{wo.complaintTitle}</div>
                <div className="text-xs text-on-surface-variant">{wo.category}</div>
              </td>
              <td className="px-6 py-4">
                <div>{wo.departmentName}</div>
                <div className="text-xs text-on-surface-variant">{wo.workerName}</div>
              </td>
              <td className="px-6 py-4">
                <Badge className={getPriorityColor((wo.priority as PriorityLevel) || PriorityLevel.LOW)}>
                  {wo.priority}
                </Badge>
              </td>
              <td className="px-6 py-4">
                <Badge variant="outline">{wo.status || wo.workStatus}</Badge>
              </td>
              <td className="px-6 py-4">
                {wo.deadline || wo.completionDeadline
                  ? new Date(wo.deadline || wo.completionDeadline || "").toLocaleDateString()
                  : "N/A"}
              </td>
              <td className="px-6 py-4">
                <Button variant="ghost" size="sm" onClick={() => navigate(`/work-orders/${wo.id}`)}>
                  View
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
