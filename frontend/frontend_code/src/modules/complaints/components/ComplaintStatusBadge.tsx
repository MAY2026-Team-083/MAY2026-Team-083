import { ComplaintStatus } from "@/types/enums";

interface ComplaintStatusBadgeProps {
  status: ComplaintStatus;
}

const STATUS_PRESENTATION: Record<ComplaintStatus, { label: string; className: string }> = {
  [ComplaintStatus.SUBMITTED]: { label: "Submitted", className: "bg-slate-100 text-slate-700" },
  [ComplaintStatus.ACKNOWLEDGED]: { label: "Acknowledged", className: "bg-blue-100 text-blue-700" },
  [ComplaintStatus.UNDER_REVIEW]: { label: "Under Review", className: "bg-blue-100 text-blue-700" },
  [ComplaintStatus.CONFIRMED]: { label: "Confirmed", className: "bg-indigo-100 text-indigo-700" },
  [ComplaintStatus.ASSIGNED]: { label: "Assigned", className: "bg-violet-100 text-violet-700" },
  [ComplaintStatus.IN_PROGRESS]: { label: "In Progress", className: "bg-amber-100 text-amber-800" },
  [ComplaintStatus.RESOLVED]: { label: "Resolved", className: "bg-cyan-100 text-cyan-800" },
  [ComplaintStatus.VERIFIED]: { label: "Verified", className: "bg-emerald-100 text-emerald-700" },
  [ComplaintStatus.CLOSED]: { label: "Closed", className: "bg-green-100 text-green-700" },
  [ComplaintStatus.REJECTED]: { label: "Rejected", className: "bg-red-100 text-red-700" },
  [ComplaintStatus.REOPENED]: { label: "Reopened", className: "bg-orange-100 text-orange-700" },
};

/** Displays a consistently styled, readable complaint status. */
export function ComplaintStatusBadge({ status }: ComplaintStatusBadgeProps) {
  const { label, className } = STATUS_PRESENTATION[status];

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-label-md font-medium ${className}`}>
      {label}
    </span>
  );
}
