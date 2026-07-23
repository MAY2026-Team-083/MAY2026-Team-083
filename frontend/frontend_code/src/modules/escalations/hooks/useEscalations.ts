import { useQuery } from "@tanstack/react-query";
import { escalationsApi } from "../api";

export function useEscalationKpiSummary() {
  return useQuery({
    queryKey: ["escalations", "kpi-summary"],
    queryFn:  escalationsApi.kpiSummary,
  });
}
