import type { ComplaintSummary } from "../types";
import { ComplaintStatusBadge } from "./ComplaintStatusBadge";

export interface ComplaintListTableProps {
  /** The list of complaint summaries to display */
  complaints: ComplaintSummary[];
  /** Whether the table is currently fetching data */
  loading?: boolean;
  /** Callback fired when the 'View' action is triggered for a specific complaint */
  onView?: (complaintId: number) => void;
  /** Optional callback for entire row clicks */
  onRowClick?: (complaint: ComplaintSummary) => void;
}

/**
 * Formats an ISO date string into a localized short date (e.g., "Jul 22, 2026").
 */
const formatDate = (dateString: string | null): string => {
  if (!dateString) return "-";
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(dateString));
  } catch {
    return dateString; // fallback to raw string if parsing fails
  }
};

/**
 * Reusable table component for displaying a list of complaints.
 * Purely presentational; delegates all data fetching and pagination to the parent.
 */
export function ComplaintListTable({
  complaints,
  loading = false,
  onView,
  onRowClick,
}: ComplaintListTableProps) {
  // ─── Loading State ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div
        className="w-full bg-surface rounded-lg border border-outline-variant overflow-hidden"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="p-6 space-y-6">
          {[...Array(5)].map((_, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <div key={i} className="animate-pulse flex space-x-4 items-center">
              <div className="h-4 bg-surface-variant rounded w-1/6"></div>
              <div className="h-4 bg-surface-variant rounded w-2/6"></div>
              <div className="h-4 bg-surface-variant rounded w-1/6"></div>
              <div className="h-6 bg-surface-variant rounded-full w-24"></div>
              <div className="h-4 bg-surface-variant rounded w-1/6"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ─── Empty State ──────────────────────────────────────────────────────────
  if (complaints.length === 0) {
    return (
      <div className="w-full bg-surface rounded-lg border border-outline-variant p-12 text-center flex flex-col items-center justify-center">
        <span
          className="material-symbols-outlined text-5xl text-outline mb-4 opacity-50"
          aria-hidden="true"
        >
          inbox
        </span>
        <h3 className="text-title-md font-semibold text-on-surface">No complaints found</h3>
        <p className="text-body-md text-on-surface-variant mt-2 max-w-md">
          There are currently no complaints matching your criteria. Try adjusting your filters or submitting a new complaint.
        </p>
      </div>
    );
  }

  // ─── Data Table ───────────────────────────────────────────────────────────
  return (
    <div className="w-full bg-surface rounded-lg border border-outline-variant overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-body-sm text-on-surface whitespace-nowrap">
          <thead className="bg-surface-container-lowest text-label-md text-on-surface-variant uppercase border-b border-outline-variant">
            <tr>
              <th scope="col" className="px-6 py-4 font-semibold tracking-wider">
                Complaint ID
              </th>
              <th scope="col" className="px-6 py-4 font-semibold tracking-wider">
                Title
              </th>
              <th scope="col" className="px-6 py-4 font-semibold tracking-wider">
                Category
              </th>
              <th scope="col" className="px-6 py-4 font-semibold tracking-wider">
                Status
              </th>
              <th scope="col" className="px-6 py-4 font-semibold tracking-wider">
                Created
              </th>
              <th scope="col" className="px-6 py-4 font-semibold tracking-wider">
                Updated
              </th>
              {onView && (
                <th scope="col" className="px-6 py-4 font-semibold text-right tracking-wider">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {complaints.map((complaint) => {
              const isInteractive = Boolean(onRowClick || onView);
              return (
                <tr
                  key={complaint.complaintId}
                  onClick={() => {
                    if (onRowClick) onRowClick(complaint);
                    else if (onView) onView(complaint.complaintId);
                  }}
                  className={`hover:bg-surface-container-low transition-colors ${
                    isInteractive ? "cursor-pointer" : ""
                  }`}
                  tabIndex={isInteractive ? 0 : undefined}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && isInteractive) {
                      e.preventDefault();
                      if (onRowClick) onRowClick(complaint);
                      else if (onView) onView(complaint.complaintId);
                    }
                  }}
                >
                  <td className="px-6 py-4 font-medium text-primary">
                    {complaint.docketNumber}
                  </td>
                  <td className="px-6 py-4 max-w-[200px] truncate" title={complaint.title}>
                    {complaint.title}
                  </td>
                  <td className="px-6 py-4 text-on-surface-variant">
                    {complaint.categoryId ? `Cat ${complaint.categoryId}` : "Uncategorized"}
                  </td>
                  <td className="px-6 py-4">
                    <ComplaintStatusBadge status={complaint.status} />
                  </td>
                  <td className="px-6 py-4 text-on-surface-variant">
                    {formatDate(complaint.submissionDate)}
                  </td>
                  <td className="px-6 py-4 text-on-surface-variant">
                    {formatDate(complaint.resolutionDate)}
                  </td>
                  {onView && (
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation(); // prevent row click from firing twice
                          onView(complaint.complaintId);
                        }}
                        className="text-primary hover:text-on-primary-container text-label-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary rounded px-3 py-1.5"
                        aria-label={`View details for complaint ${complaint.docketNumber}`}
                      >
                        View
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
