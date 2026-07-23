import { useQuery } from "@tanstack/react-query";
import { workOrdersApi, type ListWorkOrdersParams } from "../api";

/** Recent work orders for dashboard tables — full filterable list lives in the Work Orders List branch. */
export function useRecentWorkOrders(params: ListWorkOrdersParams = { limit: 5 }) {
  return useQuery({
    queryKey: ["work-orders", "recent", params],
    queryFn:  () => workOrdersApi.list(params),
  });
}

export function useWorkOrderDashboardSummary() {
  return useQuery({
    queryKey: ["work-orders", "dashboard-summary"],
    queryFn:  workOrdersApi.dashboardSummary,
  });
}
