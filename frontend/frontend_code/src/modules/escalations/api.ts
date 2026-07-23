import { apiClient } from "@/lib/api-client";
import type { EscalationKpiSummary } from "./types";

export const escalationsApi = {
  kpiSummary: () =>
    apiClient.get<EscalationKpiSummary>("/escalations/kpi-summary").then((res) => res.data),
};
