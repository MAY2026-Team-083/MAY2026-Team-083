import React from "react";
import { ComplaintStatus } from "@/types/enums";

export interface ComplaintStatusBadgeProps {
  status: ComplaintStatus | string;
  className?: string;
}

const STATUS_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
  [ComplaintStatus.SUBMITTED]: { bg: "bg-orange-100", text: "text-orange-800", label: "Submitted" },
  [ComplaintStatus.ACKNOWLEDGED]: { bg: "bg-blue-100", text: "text-blue-800", label: "Acknowledged" },
  [ComplaintStatus.CONFIRMED]: { bg: "bg-blue-100", text: "text-blue-800", label: "Confirmed" },
  [ComplaintStatus.ASSIGNED]: { bg: "bg-indigo-100", text: "text-indigo-800", label: "Assigned" },
  [ComplaintStatus.IN_PROGRESS]: { bg: "bg-blue-100", text: "text-blue-800", label: "In Progress" },
  [ComplaintStatus.RESOLVED]: { bg: "bg-emerald-100", text: "text-emerald-800", label: "Resolved" },
  [ComplaintStatus.VERIFIED]: { bg: "bg-emerald-100", text: "text-emerald-800", label: "Verified" },
  [ComplaintStatus.CLOSED]: { bg: "bg-gray-100", text: "text-gray-700", label: "Closed" },
  [ComplaintStatus.REJECTED]: { bg: "bg-red-100", text: "text-red-800", label: "Rejected" },
  [ComplaintStatus.REOPENED]: { bg: "bg-purple-100", text: "text-purple-800", label: "Reopened" },
};

export const ComplaintStatusBadge: React.FC<ComplaintStatusBadgeProps> = ({
  status,
  className = "",
}) => {
  const config = STATUS_CONFIG[status] || { bg: "bg-gray-100", text: "text-gray-700", label: status };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${config.bg} ${config.text} ${className}`}
    >
      {config.label}
    </span>
  );
};
