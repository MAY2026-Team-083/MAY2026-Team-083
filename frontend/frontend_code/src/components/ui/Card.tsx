import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { reportsApi } from "../api";
import type { ReportHistoryFilters } from "../types";

import { apiClient } from "@/lib/api-client";
import { ReportItem } from "@/types/reports";
import { PaginatedResponse } from "@/types/api";

/* ---------- Paginated reports list ---------- */
export const useReports = (page = 1) => {
  return useQuery({
    queryKey: ["reports", page],
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResponse<ReportItem>>(
        `/reports?page=${page}`
      );
      return data;
    },
  });
};

/* ---------- Report‑history with filters ---------- */
export function useReportHistory(filters: ReportHistoryFilters) {
  return useQuery({
    queryKey: ["reports", "history", filters],
    queryFn: () => reportsApi.reportHistory(filters),
  });
}

/* ---------- Department options for filters ---------- */
export function useDepartmentOptions() {
  return useQuery({
    queryKey: ["reports", "department-options"],
    queryFn: reportsApi.departmentOptions,
  });
}

/* ---------- Generate a new report (mutation) ---------- */
export function useGenerateReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reportsApi.generateReport,
    onSuccess: () => {
      toast.success(
        "Report generation started — you'll be notified when it's ready."
      );
      queryClient.invalidateQueries({ queryKey: ["reports", "history"] });
    },
    onError: () => {
      toast.error("Couldn't start report generation. Please try again.");
    },
  });
}