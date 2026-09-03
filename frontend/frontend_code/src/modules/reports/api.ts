import { apiClient } from "@/lib/api-client";
import type { Envelope, ListEnvelope } from "@/types/api";
import type {
  AnalyticsKpiSummary,
  CreateReportScheduleRequest,
  DepartmentOption,
  GenerateReportRequest,
  ReportHistoryFilters,
  ReportSummary,
  ReportResponseBackend,
} from "./types";

export const reportsApi = {
  kpiSummary: (params?: { departmentId?: number; dateFrom?: string; dateTo?: string }) =>
    apiClient.get<Envelope<AnalyticsKpiSummary>>("/dashboards/kpi", { params }).then((res) => res.data.data),

  complaintTrends: () =>
    apiClient.get<Envelope<any>>("/analytics/complaint-volume").then((res) => res.data.data?.data || []).catch(() => []),
  resolutionTrends: () =>
    apiClient.get<Envelope<any>>("/analytics/resolution-trends").then((res) => res.data.data?.points || []).catch(() => []),
  departmentPerformance: () =>
    apiClient.get<Envelope<any>>("/analytics/departments").then((res) => res.data.data?.departments || []).catch(() => []),
  categoryDistribution: () =>
    apiClient.get<Envelope<any>>("/analytics/categories").then((res) => res.data.data?.slices || []).catch(() => []),
  priorityDistribution: () =>
    apiClient.get<Envelope<any>>("/analytics/priority-distribution").then((res) => res.data.data?.slices || []).catch(() => []),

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
