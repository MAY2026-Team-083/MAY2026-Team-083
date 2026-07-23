import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { reportsApi } from "../api";
import type { ReportHistoryFilters } from "../types";

export function useReportHistory(filters: ReportHistoryFilters) {
  return useQuery({
    queryKey: ["reports", "history", filters],
    queryFn:  () => reportsApi.reportHistory(filters),
  });
}

export function useDepartmentOptions() {
  return useQuery({
    queryKey: ["reports", "department-options"],
    queryFn:  reportsApi.departmentOptions,
  });
}

export function useGenerateReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reportsApi.generateReport,
    onSuccess: () => {
      toast.success("Report generation started — you'll be notified when it's ready.");
      queryClient.invalidateQueries({ queryKey: ["reports", "history"] });
    },
    onError: () => {
      toast.error("Couldn't start report generation. Please try again.");
    },
  });
}
