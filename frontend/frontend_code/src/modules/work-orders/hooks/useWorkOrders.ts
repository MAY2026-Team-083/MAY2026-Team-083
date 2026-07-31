import { useQuery } from "@tanstack/react-query";
import {
  workOrdersApi,
  type ListWorkOrdersParams,
  getWorkOrders,
} from "../api";

import type { WorkOrderFilterParams } from "../types";

/** Recent work orders for dashboard tables */
export function useRecentWorkOrders(
  params: ListWorkOrdersParams = { limit: 5 }
) {
  return useQuery({
    queryKey: ["work-orders", "recent", params],
    queryFn: () => workOrdersApi.list(params),
  });
}

/** Dashboard KPIs */
export function useWorkOrderDashboardSummary() {
  return useQuery({
    queryKey: ["work-orders", "dashboard-summary"],
    queryFn: workOrdersApi.dashboardSummary,
  });
}

/** Generic work-order list */
export function useWorkOrders(params: WorkOrderFilterParams) {
  return useQuery({
    queryKey: ["work-orders", params],
    queryFn: () => getWorkOrders(params),
    placeholderData: (previousData) => previousData,
  });
}