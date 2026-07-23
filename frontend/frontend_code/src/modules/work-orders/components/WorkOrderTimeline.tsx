import React from "react";
import { Card } from "@/components/ui";
import { WorkStatus } from "@/types/enums";
import { useWorkOrderTimeline } from "../hooks/useWorkOrderTimeline";

export const WorkOrderTimeline: React.FC<{ workOrderId: string }> = ({ workOrderId }) => {
  const { data: timeline, isLoading, isError } = useWorkOrderTimeline(workOrderId);

  if (isLoading) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 text-on-surface">Timeline</h3>
        <div className="text-sm text-on-surface-variant animate-pulse">Loading timeline...</div>
      </Card>
    );
  }

  if (isError || !timeline) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 text-on-surface">Timeline</h3>
        <div className="text-sm text-red-500">Failed to load timeline.</div>
      </Card>
    );
  }

  const getStatusColor = (status: WorkStatus) => {
    switch (status) {
      case WorkStatus.COMPLETED:
      case WorkStatus.CLOSED:
        return "bg-green-100 text-green-800";
      case WorkStatus.CANCELLED:
        return "bg-red-100 text-red-800";
      case WorkStatus.IN_PROGRESS:
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-6 text-on-surface">Timeline</h3>
      <div className="relative border-l border-outline ml-3">
        {timeline.map((event, idx) => (
          <div key={idx} className="mb-6 ml-6 relative">
            <span className="absolute flex items-center justify-center w-6 h-6 bg-surface-variant rounded-full -left-9 ring-4 ring-surface">
              <div className="w-2.5 h-2.5 bg-primary rounded-full"></div>
            </span>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${getStatusColor(event.status)}`}>
                  {event.status.replace(/_/g, " ")}
                </span>
                <span className="text-sm text-on-surface-variant">
                  {new Date(event.updatedAt).toLocaleString()}
                </span>
              </div>
              <p className="text-sm font-medium text-on-surface mt-1">
                Updated by: {event.updatedBy}
              </p>
              {event.comment && (
                <p className="text-sm text-on-surface-variant mt-1 bg-surface-variant p-2 rounded">
                  {event.comment}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
