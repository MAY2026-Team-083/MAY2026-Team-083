import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { cn } from "@/lib/utils";
import { ExportFormat, ReportType } from "@/types/enums";
import type { DepartmentOption, GenerateReportRequest } from "../types";

export const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  [ReportType.KPI_DASHBOARD]:          "KPI Dashboard",
  [ReportType.COMPLAINT_SUMMARY]:      "Complaint Summary",
  [ReportType.DEPARTMENT_PERFORMANCE]: "Department Performance",
  [ReportType.WARD_ANALYSIS]:          "Ward Analysis",
  [ReportType.TREND_REPORT]:           "Trend Report",
  [ReportType.SLA_COMPLIANCE]:         "SLA Compliance",
  [ReportType.ACCOUNTABILITY_REPORT]:  "Accountability Report",
  [ReportType.CHRONIC_ISSUE_REPORT]:   "Chronic Issue Report",
};

interface ReportFormProps {
  departments: DepartmentOption[];
  isSubmitting: boolean;
  onSubmit: (request: GenerateReportRequest) => void;
}

/** "Generate Report" form — matches the Stitch generate_report_civicsaathi design (report type, time period, export format, optional department scope). */
export function ReportForm({ departments, isSubmitting, onSubmit }: ReportFormProps) {
  const [reportType, setReportType]   = useState<ReportType>(ReportType.DEPARTMENT_PERFORMANCE);
  const [timePeriod, setTimePeriod]   = useState("2026-Q2");
  const [exportFormat, setExportFormat] = useState<ExportFormat>(ExportFormat.PDF);
  const [departmentId, setDepartmentId] = useState<string>("");

  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <span className="p-2 bg-primary/10 rounded-DEFAULT text-primary material-symbols-outlined">add_chart</span>
        <h2 className="text-headline-lg font-bold text-on-surface">Generate Report</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div className="space-y-1.5">
          <label className="text-label-md text-on-surface-variant uppercase tracking-wider">Report Type</label>
          <Select value={reportType} onChange={(e) => setReportType(e.target.value as ReportType)}>
            {Object.values(ReportType).map((type) => (
              <option key={type} value={type}>{REPORT_TYPE_LABELS[type]}</option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <label className="text-label-md text-on-surface-variant uppercase tracking-wider">Time Period</label>
          <Input value={timePeriod} onChange={(e) => setTimePeriod(e.target.value)} placeholder="e.g. 2026-Q2 or 2026-07" />
        </div>

        <div className="space-y-1.5">
          <label className="text-label-md text-on-surface-variant uppercase tracking-wider">Department (optional)</label>
          <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.departmentId} value={dept.departmentId}>{dept.departmentName || (dept as any).name}</option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <label className="text-label-md text-on-surface-variant uppercase tracking-wider">Export Format</label>
          <div className="flex border border-outline-variant rounded-DEFAULT overflow-hidden h-[42px]">
            {(Object.values(ExportFormat) as ExportFormat[]).map((format) => (
              <button
                key={format}
                type="button"
                onClick={() => setExportFormat(format)}
                className={cn(
                  "flex-1 text-label-md font-bold flex items-center justify-center gap-1.5 transition-colors",
                  exportFormat === format
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high"
                )}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {format === ExportFormat.PDF ? "picture_as_pdf" : "table_chart"}
                </span>
                {format}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 pt-6 border-t border-outline-variant flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-on-surface-variant">
          <span className="material-symbols-outlined text-primary text-[20px]">info</span>
          <p className="text-body-sm">Report generation is async — you&apos;ll be notified when ready to download.</p>
        </div>
        <Button
          disabled={isSubmitting || !timePeriod.trim()}
          onClick={() =>
            onSubmit({
              reportType,
              timePeriod: timePeriod.trim(),
              exportFormat,
              departmentId: departmentId ? Number(departmentId) : undefined,
            })
          }
        >
          {isSubmitting ? "Generating…" : "Generate Report"}
          <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
        </Button>
      </div>
    </Card>
  );
}
