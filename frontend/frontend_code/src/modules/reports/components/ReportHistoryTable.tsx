import { EmptyState } from "@/components/feedback/EmptyState";
import { Card } from "@/components/ui/Card";
import { formatDateTime } from "@/lib/utils";
import type { ReportResponseBackend } from "../types";
import { REPORT_TYPE_LABELS } from "./ReportForm";

interface ReportHistoryTableProps {
  reports: ReportResponseBackend[];
}

/** Report history table — matches Stitch "Previous Reports" table (ID, type, period, format, generated at, download action). */
export function ReportHistoryTable({ reports }: ReportHistoryTableProps) {
  if (reports.length === 0) {
    return (
      <Card className="p-6">
        <EmptyState icon="description" title="No reports match these filters" description="Try widening the date range or clearing a filter." />
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-low border-b border-outline-variant">
              <th className="px-4 py-3 text-label-md text-on-surface-variant uppercase tracking-wider">Report ID</th>
              <th className="px-4 py-3 text-label-md text-on-surface-variant uppercase tracking-wider">Type</th>
              <th className="px-4 py-3 text-label-md text-on-surface-variant uppercase tracking-wider">Department</th>
              <th className="px-4 py-3 text-label-md text-on-surface-variant uppercase tracking-wider">Period</th>
              <th className="px-4 py-3 text-label-md text-on-surface-variant uppercase tracking-wider">Format</th>
              <th className="px-4 py-3 text-label-md text-on-surface-variant uppercase tracking-wider">Generated At</th>
              <th className="px-4 py-3 text-label-md text-on-surface-variant uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {reports.map((report) => {
              return (
                <tr key={report.reportId} className="hover:bg-surface-container-low transition-colors">
                  <td className="px-4 py-4 text-label-md font-bold text-primary">RPT-{report.reportId}</td>
                  <td className="px-4 py-4 text-body-sm font-semibold text-on-surface">{REPORT_TYPE_LABELS[report.reportType]}</td>
                  <td className="px-4 py-4 text-body-sm text-on-surface-variant">All</td>
                  <td className="px-4 py-4 text-body-sm text-on-surface-variant">{report.timePeriod}</td>
                  <td className="px-4 py-4 text-body-sm text-on-surface-variant">
                    <span className="inline-flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">
                        {report.exportFormat === "PDF" ? "picture_as_pdf" : "table_chart"}
                      </span>
                      {report.exportFormat}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-body-sm text-on-surface-variant">{formatDateTime(report.generatedAt)}</td>
                  <td className="px-4 py-4">
                    {report.downloadUrl ? (
                      <a
                        href={report.downloadUrl}
                        className="text-primary hover:bg-primary/10 p-2 rounded-full inline-flex transition-colors"
                        aria-label={`Download report RPT-${report.reportId}`}
                      >
                        <span className="material-symbols-outlined">download</span>
                      </a>
                    ) : (
                      <span className="text-outline p-2 inline-flex cursor-not-allowed">
                        <span className="material-symbols-outlined">download</span>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
