import { apiClient } from "@/lib/api-client";
import type { EscalationKpiSummary, SLAPolicy, CreateSLAPolicyRequest } from "./types";

export const escalationsApi = {
  kpiSummary: () =>
    apiClient.get<EscalationKpiSummary>("/escalations/kpi-summary").then((res) => res.data),

  getSlaPolicies: () =>
    apiClient.get<SLAPolicy[]>("/escalations/sla-policies").then((res) => res.data),

  createSlaPolicy: (body: CreateSLAPolicyRequest) =>
    apiClient.post<SLAPolicy>("/escalations/sla-policies", body).then((res) => res.data),

  deleteSlaPolicy: (id: string) =>
    apiClient.delete(`/escalations/sla-policies/${id}`).then((res) => res.data),
};
