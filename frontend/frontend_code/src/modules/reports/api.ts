import { apiClient } from "@/lib/api-client";
import type { Envelope, ListEnvelope } from "@/types/api";
import type {
  AnalyticsKpiSummary,
  CategoryDistributionSlice,
  ComplaintTrendPoint,
  CreateReportScheduleRequest,
  DepartmentOption,
  DepartmentPerformance,
  GenerateReportRequest,
  PriorityDistributionSlice,
  ReportHistoryFilters,
  ReportSummary,
  ResolutionTrendPoint,
  ReportResponseBackend,
} from "./types";

export const reportsApi = {
  kpiSummary: (params?: { departmentId?: number; dateFrom?: string; dateTo?: string }) =>
    apiClient.get<Envelope<AnalyticsKpiSummary>>("/dashboards/kpi", { params }).then((res) => res.data.data),

  complaintTrends: () => Promise.resolve([] as ComplaintTrendPoint[]),
  resolutionTrends: () => Promise.resolve([] as ResolutionTrendPoint[]),
  departmentPerformance: () => Promise.resolve([] as DepartmentPerformance[]),
  categoryDistribution: () => Promise.resolve([] as CategoryDistributionSlice[]),
  priorityDistribution: () => Promise.resolve([] as PriorityDistributionSlice[]),

  generateReport: (body: GenerateReportRequest) =>
    apiClient.post<Envelope<ReportSummary>>("/reports", body).then((res) => res.data.data),

  reportHistory: (filters?: ReportHistoryFilters) =>
    apiClient.get<ListEnvelope<ReportResponseBackend>>("/reports", { params: filters }).then((res) => res.data),

  exportReport: (id: number | string) =>
    apiClient.get(`/reports/${id}/export`, { responseType: "blob" }).then((res) => res.data),

  departmentOptions: () =>
    apiClient.get<Envelope<DepartmentOption[]>>("/departments/options").then((res) => res.data.data),

  listSchedules: () =>
    apiClient.get<Envelope<any[]>>("/report-schedules").then((res) => res.data.data),

  createSchedule: (body: CreateReportScheduleRequest) =>
    apiClient.post<Envelope<any>>("/report-schedules", body).then((res) => res.data.data),

  updateSchedule: (id: number | string, body: any) =>
    apiClient.patch<Envelope<any>>(`/report-schedules/${id}`, body).then((res) => res.data.data),

  deleteSchedule: (id: number | string) =>
    apiClient.delete(`/report-schedules/${id}`).then((res) => res.data),
};
