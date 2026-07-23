import { apiClient } from "@/lib/api-client";
import type { PaginatedResponse } from "@/types/api";
import type { Priority } from "@/types/enums";
import type { ComplaintDashboardSummary, ComplaintListItem, OfficerDashboardSummary } from "./types";

export interface ListComplaintsParams {
  limit?:      number;
  priority?:   Priority[];
}

export const complaintsApi = {
  list: (params: ListComplaintsParams = {}) =>
    apiClient
      .get<PaginatedResponse<ComplaintListItem>>("/complaints", {
        params: { limit: params.limit, priority: params.priority?.join(",") },
      })
      .then((res) => res.data),

  dashboardSummary: () =>
    apiClient.get<ComplaintDashboardSummary>("/complaints/dashboard-summary").then((res) => res.data),

  officerDashboardSummary: () =>
    apiClient.get<OfficerDashboardSummary>("/complaints/officer-dashboard-summary").then((res) => res.data),
};
