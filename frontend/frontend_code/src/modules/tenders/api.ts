import { apiClient } from "@/lib/api-client";
import type { Envelope, ListEnvelope } from "@/types/api";
import type { Tender, CreateTenderRequest, TenderFilterParams } from "./types";

export const tendersApi = {
  getTenders: (params?: TenderFilterParams) =>
    apiClient.get<ListEnvelope<Tender>>("/tenders", { params }).then((res) => res.data.data),

  getTenderSummary: () =>
    apiClient.get<Envelope<Record<string, any>>>("/tenders/summary").then((res) => res.data.data),

  getTenderById: (id: number) =>
    apiClient.get<Envelope<Tender>>(`/tenders/${id}`).then((res) => res.data.data),

  createTender: (body: CreateTenderRequest) =>
    apiClient.post<Envelope<Tender>>("/tenders", body).then((res) => res.data.data),
};
