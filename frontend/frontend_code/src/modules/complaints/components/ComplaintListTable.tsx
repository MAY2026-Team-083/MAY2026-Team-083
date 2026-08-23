import { useState } from "react";
import type { ComplaintListItem } from "../types";
import { ComplaintStatusBadge } from "./ComplaintStatusBadge";
import { PriorityLevel } from "@/types/enums";
import { Button } from "@/components/ui/Button";

export interface ComplaintListTableProps {
  complaints: ComplaintListItem[];
  loading?: boolean;
  onView?: (complaintId: number) => void;
  onRowClick?: (complaint: ComplaintListItem) => void;
}

const formatDate = (dateString?: string | null): string => {
  if (!dateString) return "-";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(dateString));
  } catch {
    return dateString;
  }
};

const PRIORITY_STYLES: Record<PriorityLevel, string> = {
  [PriorityLevel.LOW]:      "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300",
  [PriorityLevel.MEDIUM]:   "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold",
  [PriorityLevel.HIGH]:     "bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 font-extrabold",
  [PriorityLevel.CRITICAL]: "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 font-black",
};

export function ComplaintListTable({
  complaints,
  loading = false,
  onView,
  onRowClick,
}: ComplaintListTableProps) {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  if (loading) {
    return (
      <div className="w-full bg-surface rounded-3xl border border-outline-variant/60 p-6 space-y-4 shadow-sm animate-pulse">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-14 bg-surface-container-low rounded-2xl" />
        ))}
      </div>
    );
  }

  if (complaints.length === 0) {
    return (
      <div className="w-full bg-surface rounded-3xl border border-outline-variant/60 p-12 text-center flex flex-col items-center justify-center space-y-3">
        <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant/50">
          <span className="material-symbols-outlined text-[32px]">inbox</span>
        </div>
        <h3 className="text-title-md font-extrabold text-on-surface">No Complaints Found</h3>
        <p className="text-body-sm text-on-surface-variant max-w-md">
          There are currently no complaints matching your criteria. Try adjusting your search query or filters.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full bg-surface rounded-3xl border border-outline-variant/60 overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-body-sm text-on-surface border-collapse">
          <thead className="bg-surface-container-low text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/50 sticky top-0 z-10">
            <tr>
              <th scope="col" className="py-4 px-6">DOCKET ID</th>
              <th scope="col" className="py-4 px-6">CATEGORY</th>
              <th scope="col" className="py-4 px-6">LOCATION</th>
              <th scope="col" className="py-4 px-6">STATUS</th>
              <th scope="col" className="py-4 px-6">PRIORITY</th>
              <th scope="col" className="py-4 px-6">LAST UPDATE</th>
              <th scope="col" className="py-4 px-6 text-right">ACTION</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-outline-variant/30">
            {complaints.map((c) => {
              const isExpanded = expandedId === c.complaintId;

              return (
                <tr key={c.complaintId} className="contents">
                  {/* Primary Row */}
                  <tr
                    onClick={() => setExpandedId(isExpanded ? null : c.complaintId)}
                    className={`transition-all cursor-pointer ${
                      isExpanded
                        ? "bg-surface-container-low/80 font-semibold"
                        : "hover:bg-surface-container-low/40"
                    }`}
                  >
                    {/* Docket Number */}
                    <td className="py-4 px-6 font-extrabold text-blue-600 dark:text-blue-400 font-mono text-xs flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px] text-on-surface-variant/60">
                        {isExpanded ? "unfold_less" : "unfold_more"}
                      </span>
                      #{c.docketNumber}
                    </td>

                    {/* Category */}
                    <td className="py-4 px-6 font-bold text-xs text-on-surface">
                      {c.category}
                    </td>

                    {/* Location */}
                    <td className="py-4 px-6 text-on-surface-variant text-xs max-w-[220px] truncate" title={c.location}>
                      {c.location}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-6">
                      <ComplaintStatusBadge status={c.status} />
                    </td>

                    {/* Priority */}
                    <td className="py-4 px-6">
                      {c.priority && (
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] uppercase tracking-wide ${PRIORITY_STYLES[c.priority]}`}>
                          {c.priority}
                        </span>
                      )}
                    </td>

                    {/* Updated At */}
                    <td className="py-4 px-6 text-xs text-on-surface-variant/80 font-semibold">
                      {formatDate(c.updatedAt)}
                    </td>

                    {/* Action */}
                    <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (onView) onView(c.complaintId);
                          else if (onRowClick) onRowClick(c);
                        }}
                        className="border-outline-variant/60 text-primary font-bold text-xs h-8 px-3 rounded-xl hover:bg-surface-container"
                      >
                        View Details
                      </Button>
                    </td>
                  </tr>

                  {/* Inline Expanded Preview */}
                  {isExpanded && (
                    <tr className="bg-blue-50/40 dark:bg-slate-900/80 border-b-2 border-blue-500/40">
                      <td colSpan={7} className="p-6">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <span className="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-wider block">
                              LOCATION & DOCKET DETAILS
                            </span>
                            <p className="text-body-sm font-bold text-on-surface">
                              {c.location}
                            </p>
                            <p className="text-xs text-on-surface-variant">
                              Last updated on {formatDate(c.updatedAt)} • Ward 174 — HSR Layout
                            </p>
                          </div>

                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => {
                              if (onView) onView(c.complaintId);
                              else if (onRowClick) onRowClick(c);
                            }}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shrink-0"
                          >
                            Open Full Case View
                          </Button>
                        </div>
                      </td>
                    </tr>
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
