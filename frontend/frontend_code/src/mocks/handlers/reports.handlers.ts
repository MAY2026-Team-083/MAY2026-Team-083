import { http, HttpResponse } from "msw";
import type { GenerateReportRequest, ReportSummary } from "@/modules/reports/types";
import {
  mockAnalyticsKpiSummary,
  mockCategoryDistribution,
  mockComplaintTrends,
  mockDepartmentOptions,
  mockDepartmentPerformance,
  mockPriorityDistribution,
  mockReportHistory,
  mockResolutionTrends,
} from "../data/reports.data";

export const reportsHandlers = [
  http.get("*/dashboards/kpi", () => HttpResponse.json(mockAnalyticsKpiSummary)),
  http.get("*/analytics/complaint-trends", () => HttpResponse.json(mockComplaintTrends)),
  http.get("*/analytics/resolution-trends", () => HttpResponse.json(mockResolutionTrends)),
  http.get("*/analytics/department-performance", () => HttpResponse.json(mockDepartmentPerformance)),
  http.get("*/analytics/category-distribution", () => HttpResponse.json(mockCategoryDistribution)),
  http.get("*/analytics/priority-distribution", () => HttpResponse.json(mockPriorityDistribution)),

  http.get("*/departments/options", () => HttpResponse.json(mockDepartmentOptions)),

  http.post("*/reports", async ({ request }) => {
    const body = (await request.json()) as GenerateReportRequest;
    const created: ReportSummary = {
      reportId:     Math.max(...mockReportHistory.map((r) => r.reportId)) + 1,
      reportType:   body.reportType,
      timePeriod:   body.timePeriod,
      exportFormat: body.exportFormat,
      departmentId: body.departmentId,
      status:       "GENERATING",
      generatedAt:  new Date().toISOString(),
      downloadUrl:  null,
    };
    mockReportHistory.unshift(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.get("*/reports", ({ request }) => {
    const url = new URL(request.url);
    const reportType   = url.searchParams.get("reportType");
    const departmentId = url.searchParams.get("departmentId");
    const dateFrom      = url.searchParams.get("dateFrom");
    const dateTo         = url.searchParams.get("dateTo");
    const page           = Number(url.searchParams.get("page") ?? 1);
    const pageSize        = Number(url.searchParams.get("pageSize") ?? 10);

    let filtered = mockReportHistory;
    if (reportType)   filtered = filtered.filter((r) => r.reportType === reportType);
    if (departmentId) filtered = filtered.filter((r) => String(r.departmentId) === departmentId);
    if (dateFrom)      filtered = filtered.filter((r) => r.generatedAt >= dateFrom);
    if (dateTo)         filtered = filtered.filter((r) => r.generatedAt <= dateTo);

    const total = filtered.length;
    const start = (page - 1) * pageSize;
    const data  = filtered.slice(start, start + pageSize);

    return HttpResponse.json({ data, meta: { page, pageSize, total } });
  }),
];
