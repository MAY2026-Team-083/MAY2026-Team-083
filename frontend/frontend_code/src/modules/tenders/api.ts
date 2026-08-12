import { apiClient } from "@/lib/api-client";
import type { Tender, CreateTenderRequest, TenderFilterParams } from "./types";

export const tendersApi = {
  getTenders: (params?: TenderFilterParams) =>
    apiClient.get<Tender[]>("/tenders", { params }).then((res) => res.data),

  getTenderById: (id: number) =>
    apiClient.get<Tender>(`/tenders/${id}`).then((res) => res.data),

  createTender: (body: CreateTenderRequest) =>
    apiClient.post<Tender>("/tenders", body).then((res) => res.data),
};
