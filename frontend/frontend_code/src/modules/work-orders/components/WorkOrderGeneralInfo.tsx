import React from "react";
import { Card, Badge } from "@/components/ui";
import { WorkOrder } from "../types";

export const WorkOrderGeneralInfo: React.FC<{ workOrder: WorkOrder }> = ({ workOrder }) => {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4 text-on-surface">General Information</h3>
      <div className="space-y-4">
        <div>
          <span className="text-sm text-on-surface-variant block mb-1">Work Order ID</span>
          <span className="font-medium text-on-surface">{workOrder.id}</span>
        </div>
        <div>
          <span className="text-sm text-on-surface-variant block mb-1">Complaint ID</span>
          <span className="font-medium text-on-surface">{workOrder.complaintId}</span>
        </div>
        <div>
          <span className="text-sm text-on-surface-variant block mb-1">Title</span>
          <span className="text-on-surface">{workOrder.complaintTitle}</span>
        </div>
        <div>
          <span className="text-sm text-on-surface-variant block mb-1">Category</span>
          <span className="text-on-surface">{workOrder.category}</span>
        </div>
        <div>
          <span className="text-sm text-on-surface-variant block mb-1">Description</span>
          <p className="text-sm text-on-surface">{workOrder.description || "No description provided."}</p>
        </div>
        <div className="flex gap-4">
          <div>
            <span className="text-sm text-on-surface-variant block mb-1">Priority</span>
            <Badge>{workOrder.priority}</Badge>
          </div>
          <div>
            <span className="text-sm text-on-surface-variant block mb-1">Status</span>
            <Badge variant="outline">{workOrder.status}</Badge>
          </div>
        </div>
      </div>
    </Card>
  );
};
