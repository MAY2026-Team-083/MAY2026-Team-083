import { http, HttpResponse } from "msw";
import {
  mockAnalyticsKpiSummary,
  mockCategoryDistribution,
  mockComplaintTrends,
  mockDepartmentPerformance,
  mockPriorityDistribution,
  mockResolutionTrends,
} from "../data/reports.data";

export const reportsHandlers = [
  http.get("*/dashboards/kpi", () => HttpResponse.json(mockAnalyticsKpiSummary)),
  http.get("*/analytics/complaint-trends", () => HttpResponse.json(mockComplaintTrends)),
  http.get("*/analytics/resolution-trends", () => HttpResponse.json(mockResolutionTrends)),
  http.get("*/analytics/department-performance", () => HttpResponse.json(mockDepartmentPerformance)),
  http.get("*/analytics/category-distribution", () => HttpResponse.json(mockCategoryDistribution)),
  http.get("*/analytics/priority-distribution", () => HttpResponse.json(mockPriorityDistribution)),
];
