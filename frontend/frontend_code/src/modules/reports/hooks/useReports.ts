import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { reportsApi } from "../api";
import type { GenerateReportRequest, ReportHistoryFilters } from "../types";

/** Paginated report history with filters — used by GenerateReportPage. */
export const useReportHistory = (filters: ReportHistoryFilters) =>
  useQuery({
    queryKey: ["reports", "history", filters],
    queryFn:  () => reportsApi.reportHistory(filters),
  });

/** Fire-and-forget mutation to generate a new report. */
export const useGenerateReport = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: GenerateReportRequest) => reportsApi.generateReport(request),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reports", "history"] });
    },
  });
};

/** Lightweight list of departments for the report-filter select box. */
export const useDepartmentOptions = () =>
  useQuery({
    queryKey: ["departments", "options"],
    queryFn:  reportsApi.departmentOptions,
  });

/** Paginated report list (legacy — kept for backward compat). */
export const useReports = (page = 1) => {
  return useQuery({
    queryKey: ["reports", page],
    queryFn:  () => reportsApi.reportHistory({ page }),
  });
};
