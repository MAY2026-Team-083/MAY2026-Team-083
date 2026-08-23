import React from "react";
import { Card } from "@/components/ui";
import { WorkOrder } from "../types";

export const WorkOrderLocation: React.FC<{ workOrder: WorkOrder }> = ({ workOrder }) => {
  if (!workOrder.location) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 text-on-surface">Location</h3>
        <p className="text-sm text-on-surface-variant">No location data available.</p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4 text-on-surface">Location</h3>
      <div className="space-y-4">
        <div>
          <span className="text-sm text-on-surface-variant block mb-1">Address</span>
          <span className="text-on-surface">
            {typeof workOrder.location === "string"
              ? workOrder.location
              : (workOrder.location as any)?.address || "N/A"}
          </span>
        </div>
        <div>
          <span className="text-sm text-on-surface-variant block mb-1">Coordinates</span>
          <span className="text-on-surface text-sm">
            {typeof workOrder.location === "object" && workOrder.location
              ? `Lat: ${(workOrder.location as any).lat}, Lng: ${(workOrder.location as any).lng}`
              : "Coordinates N/A"}
          </span>
        </div>
        <div className="w-full h-48 bg-surface-variant rounded flex items-center justify-center border">
          <span className="text-sm text-on-surface-variant">Map Placeholder</span>
        </div>
      </div>
    </Card>
  );
};
