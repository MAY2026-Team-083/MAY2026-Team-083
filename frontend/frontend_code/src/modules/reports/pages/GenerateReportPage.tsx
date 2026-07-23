import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { LoadingSpinner } from "@/components/feedback/LoadingSpinner";
import { ReportType } from "@/types/enums";
import { REPORT_TYPE_LABELS, ReportForm } from "../components/ReportForm";
import { ReportHistoryTable } from "../components/ReportHistoryTable";
import { useDepartmentOptions, useGenerateReport, useReportHistory } from "../hooks/useReports";
import type { ReportHistoryFilters } from "../types";

const PAGE_SIZE = 5;

export function GenerateReportPage() {
  const [filters, setFilters] = useState<ReportHistoryFilters>({ page: 1, pageSize: PAGE_SIZE });

  const departments   = useDepartmentOptions();
  const history        = useReportHistory(filters);
  const generateReport = useGenerateReport();

  const departmentsById = useMemo(
    () => Object.fromEntries((departments.data ?? []).map((d) => [d.departmentId, d.name])),
    [departments.data]
  );

  const total      = history.data?.meta.total ?? 0;
  const page       = history.data?.meta.page ?? 1;
  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd   = Math.min(page * PAGE_SIZE, total);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" subtitle="Generate on-demand reports and review previously generated files." />

      <ReportForm
        departments={departments.data ?? []}
        isSubmitting={generateReport.isPending}
        onSubmit={(request) => generateReport.mutate(request)}
      />

      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <h2 className="text-headline-lg font-bold text-on-surface">Previous Reports</h2>
            <span className="bg-surface-container-highest text-on-surface px-3 py-1 rounded-full text-label-md">{total} Total</span>
          </div>
          <Button variant="outline" onClick={() => history.refetch()}>
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            Refresh
          </Button>
        </div>

        <Card className="p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="text-label-md text-on-surface-variant uppercase tracking-wider">Report Type</label>
              <Select
                value={filters.reportType ?? ""}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, page: 1, reportType: (e.target.value || undefined) as ReportType | undefined }))
                }
              >
                <option value="">All Types</option>
                {Object.values(ReportType).map((type) => (
                  <option key={type} value={type}>{REPORT_TYPE_LABELS[type]}</option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-label-md text-on-surface-variant uppercase tracking-wider">Department</label>
              <Select
                value={filters.departmentId ?? ""}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, page: 1, departmentId: e.target.value ? Number(e.target.value) : undefined }))
                }
              >
                <option value="">All Departments</option>
                {(departments.data ?? []).map((dept) => (
                  <option key={dept.departmentId} value={dept.departmentId}>{dept.name}</option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-label-md text-on-surface-variant uppercase tracking-wider">From</label>
              <Input
                type="date"
                value={filters.dateFrom?.slice(0, 10) ?? ""}
                onChange={(e) => setFilters((f) => ({ ...f, page: 1, dateFrom: e.target.value || undefined }))}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-label-md text-on-surface-variant uppercase tracking-wider">To</label>
              <Input
                type="date"
                value={filters.dateTo?.slice(0, 10) ?? ""}
                onChange={(e) => setFilters((f) => ({ ...f, page: 1, dateTo: e.target.value || undefined }))}
              />
            </div>
          </div>
        </Card>

        {history.isLoading && <LoadingSpinner />}
        {history.data && (
          <>
            <ReportHistoryTable reports={history.data.data} departmentsById={departmentsById} />

            <div className="flex items-center justify-between mt-4 text-body-sm text-on-surface-variant">
              <p>
                Showing <span className="font-bold text-on-surface">{rangeStart}-{rangeEnd}</span> of {total} reports
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                </Button>
                <span className="text-label-md font-bold text-on-surface">{page} / {totalPages}</span>
                <Button
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}
                >
                  <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
