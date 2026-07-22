import { apiClient } from "@/lib/api-client";
import type { PaginatedResponse } from "@/types/api";
import type { WorkOrderDashboardSummary, WorkOrderListItem } from "./types";

export interface ListWorkOrdersParams {
  limit?: number;
}

export const workOrdersApi = {
  list: (params: ListWorkOrdersParams = {}) =>
    apiClient
      .get<PaginatedResponse<WorkOrderListItem>>("/work-orders", { params })
      .then((res) => res.data),

  dashboardSummary: () =>
    apiClient.get<WorkOrderDashboardSummary>("/work-orders/dashboard-summary").then((res) => res.data),
};
