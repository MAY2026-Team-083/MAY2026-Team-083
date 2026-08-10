import { apiClient } from "@/lib/api-client";
import type { Envelope, ListEnvelope } from "@/types/api";
import type { EscalationKpiSummary, SLAPolicy, CreateSLAPolicyRequest, OverdueComplaintItem, ChronicComplaintItem } from "./types";

export const escalationsApi = {
  kpiSummary: () =>
    apiClient.get<Envelope<EscalationKpiSummary>>("/sla-policies/kpi-summary").then((res) => res.data.data),

  getSlaPolicies: (params?: { page?: number; pageSize?: number; categoryId?: number }) =>
    apiClient.get<ListEnvelope<SLAPolicy>>("/sla-policies", { params }).then((res) => res.data),

  createSlaPolicy: (body: CreateSLAPolicyRequest) =>
    apiClient.post<Envelope<SLAPolicy>>("/sla-policies", body).then((res) => res.data.data),

  updateSlaPolicy: (id: number | string, body: Partial<CreateSLAPolicyRequest>) =>
    apiClient.patch<Envelope<SLAPolicy>>(`/sla-policies/${id}`, body).then((res) => res.data.data),

  deleteSlaPolicy: (_id: number | string) =>
    Promise.resolve(),

  getOverdueComplaints: (policyId: number | string) =>
    apiClient.get<Envelope<OverdueComplaintItem[]>>(`/sla-policies/${policyId}/overdue-complaints`).then((res) => res.data.data),

  getChronicComplaints: (policyId: number | string) =>
    apiClient.get<Envelope<ChronicComplaintItem[]>>(`/sla-policies/${policyId}/chronic-complaints`).then((res) => res.data.data),
};
