import React from "react";
import { ComplaintStatusBadge } from "./ComplaintStatusBadge";

export interface TimelineItem {
  id: string | number;
  status: string;
  timestamp: string;
  notes?: string;
  performedBy?: string;
}

export interface StatusTimelineProps {
  history: TimelineItem[];
  className?: string;
}

export const StatusTimeline: React.FC<StatusTimelineProps> = ({
  history,
  className = "",
}) => {
  if (!history || history.length === 0) {
    return <p className="text-body-sm text-on-surface-variant italic">No status history available.</p>;
  }

  return (
    <div className={`space-y-6 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-outline-variant/40 ${className}`}>
      {history.map((item, index) => (
        <div key={item.id || index} className="relative flex items-start gap-4 pl-8">
          <span className="absolute left-1.5 top-1 w-4 h-4 rounded-full bg-primary border-2 border-surface shadow-sm" />
          <div className="flex-1 bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-4 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <ComplaintStatusBadge status={item.status} />
              <span className="text-[11px] font-semibold text-on-surface-variant">{item.timestamp}</span>
            </div>
            {item.notes && <p className="text-body-sm text-on-surface mt-1">{item.notes}</p>}
            {item.performedBy && (
              <p className="text-[11px] font-medium text-on-surface-variant/80">By: {item.performedBy}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
