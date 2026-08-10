import type { Tender, CreateTenderRequest, TenderFilterParams } from "./types";

export const tendersApi = {
  getTenders: (_params?: TenderFilterParams) =>
    Promise.resolve<Tender[]>([]),

  getTenderById: (_id: number) =>
    Promise.resolve<any>(null),

  createTender: (_body: CreateTenderRequest) =>
    Promise.reject(new Error("Service Unavailable: Tender publication backend is not implemented.")),
};
