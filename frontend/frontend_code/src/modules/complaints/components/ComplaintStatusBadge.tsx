import { ComplaintStatus } from "@/types/enums";

interface ComplaintStatusBadgeProps {
  status: ComplaintStatus;
  hasProvider?: boolean;
}

const STATUS_PRESENTATION: Record<ComplaintStatus, { label: string; className: string }> = {
  [ComplaintStatus.SUBMITTED]: { label: "Submitted", className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  [ComplaintStatus.ACKNOWLEDGED]: { label: "Acknowledged", className: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
  [ComplaintStatus.UNDER_REVIEW]: { label: "Under Review", className: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" },
  [ComplaintStatus.CONFIRMED]: { label: "Verified / Ready for Assignment", className: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-300/50" },
  [ComplaintStatus.ASSIGNED]: { label: "Provider Assigned", className: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300 border border-violet-300/50" },
  [ComplaintStatus.IN_PROGRESS]: { label: "In Progress", className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  [ComplaintStatus.RESOLVED]: { label: "Resolved", className: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300" },
  [ComplaintStatus.VERIFIED]: { label: "Verified", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
  [ComplaintStatus.CLOSED]: { label: "Closed", className: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300" },
  [ComplaintStatus.REJECTED]: { label: "Rejected", className: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
  [ComplaintStatus.REOPENED]: { label: "Reopened", className: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300" },
};

/** Displays a consistently styled, readable complaint status. */
export function ComplaintStatusBadge({ status, hasProvider }: ComplaintStatusBadgeProps) {
  let { label, className } = STATUS_PRESENTATION[status] || { label: status, className: "bg-slate-100 text-slate-700" };

  if (status === ComplaintStatus.ASSIGNED && hasProvider === false) {
    label = "Verified / Ready for Assignment";
    className = "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-300/50";
  }

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-label-md font-extrabold ${className}`}>
      {label}
    </span>
  );
}
