import type { ComplaintListItem } from "../types";
import { ComplaintStatusBadge } from "./ComplaintStatusBadge";
import { Priority } from "@/types/enums";

export interface ComplaintListTableProps {
  /** The list of complaint summaries to display */
  complaints: ComplaintListItem[];
  /** Whether the table is currently fetching data */
  loading?: boolean;
  /** Callback fired when the 'View' action is triggered for a specific complaint */
  onView?: (complaintId: number) => void;
  /** Optional callback for entire row clicks */
  onRowClick?: (complaint: ComplaintListItem) => void;
}

const formatDate = (dateString: string | null): string => {
  if (!dateString) return "-";
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(dateString));
  } catch {
    return dateString;
  }
};

const PRIORITY_STYLES: Record<Priority, string> = {
  [Priority.LOW]:      "bg-slate-100 text-slate-700",
  [Priority.MEDIUM]:   "bg-blue-100 text-blue-800 font-semibold",
  [Priority.HIGH]:     "bg-orange-100 text-orange-800 font-bold",
  [Priority.CRITICAL]: "bg-red-100 text-red-800 font-extrabold",
};

export function ComplaintListTable({
  complaints,
  loading = false,
  onView,
  onRowClick,
}: ComplaintListTableProps) {
  if (loading) {
    return (
      <div
        className="w-full bg-surface rounded-2xl border border-outline-variant/50 overflow-hidden shadow-sm p-6 space-y-4"
        aria-busy="true"
      >
        {[...Array(5)].map((_, i) => (
          <div key={i} className="animate-pulse flex items-center justify-between gap-4">
            <div className="h-4 bg-surface-variant rounded w-1/6" />
            <div className="h-4 bg-surface-variant rounded w-2/6" />
            <div className="h-4 bg-surface-variant rounded w-1/6" />
            <div className="h-6 bg-surface-variant rounded-full w-24" />
          </div>
        ))}
      </div>
    );
  }

  if (complaints.length === 0) {
    return (
      <div className="w-full bg-surface rounded-2xl border border-outline-variant/50 p-12 text-center flex flex-col items-center justify-center space-y-3">
        <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant/50">
          <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
            inbox
          </span>
        </div>
        <h3 className="text-title-md font-bold text-on-surface">No complaints found</h3>
        <p className="text-body-sm text-on-surface-variant max-w-md">
          There are currently no complaints matching your criteria. Try adjusting your filters or submitting a new complaint.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full bg-surface rounded-2xl border border-outline-variant/50 overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-body-sm text-on-surface border-collapse">
          <thead className="bg-surface-container-low text-[11px] font-bold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/40">
            <tr>
              <th scope="col" className="px-6 py-3.5">Docket ID</th>
              <th scope="col" className="px-6 py-3.5">Category</th>
              <th scope="col" className="px-6 py-3.5">Location</th>
              <th scope="col" className="px-6 py-3.5">Status</th>
              <th scope="col" className="px-6 py-3.5">Priority</th>
              <th scope="col" className="px-6 py-3.5">Last Update</th>
              <th scope="col" className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30">
            {complaints.map((complaint) => {
              const isInteractive = Boolean(onRowClick || onView);
              return (
                <tr
                  key={complaint.complaintId}
                  onClick={() => {
                    if (onRowClick) onRowClick(complaint);
                    else if (onView) onView(complaint.complaintId);
                  }}
                  className={`hover:bg-surface-container-low/60 transition-colors ${
                    isInteractive ? "cursor-pointer" : ""
                  }`}
                  tabIndex={isInteractive ? 0 : undefined}
                >
                  <td className="px-6 py-4 font-bold text-primary">
                    {complaint.docketNumber}
                  </td>
                  <td className="px-6 py-4 font-medium text-on-surface">
                    {complaint.category}
                  </td>
                  <td className="px-6 py-4 text-on-surface-variant max-w-[220px] truncate" title={complaint.location}>
                    {complaint.location}
                  </td>
                  <td className="px-6 py-4">
                    <ComplaintStatusBadge status={complaint.status} />
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] uppercase tracking-wide ${PRIORITY_STYLES[complaint.priority]}`}>
                      {complaint.priority}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-on-surface-variant/80">
                    {formatDate(complaint.updatedAt)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onView) onView(complaint.complaintId);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-outline-variant/60 text-primary font-semibold text-body-sm hover:bg-primary/10 transition-colors"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
