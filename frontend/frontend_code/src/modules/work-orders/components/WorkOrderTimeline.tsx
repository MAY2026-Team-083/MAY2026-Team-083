import React from "react";
import { Card, Badge } from "@/components/ui";
import { WorkOrder } from "../types";

export const WorkOrderTimeline: React.FC<{ workOrder: WorkOrder }> = ({ workOrder }) => {
  if (!workOrder.statusHistory || workOrder.statusHistory.length === 0) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 text-on-surface">Timeline</h3>
        <p className="text-sm text-on-surface-variant">No history available.</p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4 text-on-surface">Timeline</h3>
      <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
        {workOrder.statusHistory.map((history, idx) => (
          <div key={idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
            <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white bg-slate-300 group-[.is-active]:bg-emerald-500 text-slate-50 group-[.is-active]:text-emerald-50 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2">
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"></path></svg>
            </div>
            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-4 rounded border shadow">
              <div className="flex items-center justify-between space-x-2 mb-1">
                <div className="font-bold text-slate-900">{history.updatedBy}</div>
                <time className="text-xs font-medium text-slate-500">{new Date(history.updatedAt).toLocaleString()}</time>
              </div>
              <div className="mb-2"><Badge variant="outline">{history.status}</Badge></div>
              <div className="text-slate-500 text-sm">{history.comment}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
