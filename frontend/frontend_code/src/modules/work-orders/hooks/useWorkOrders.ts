import { useQuery } from "@tanstack/react-query";
import {
  workOrdersApi,
  type ListWorkOrdersParams,
  getWorkOrders,
} from "../api";
import { WorkOrderFilterParams } from "../types";

/** Recent work orders for dashboard tables — full filterable list lives in the Work Orders List branch. */
export function useRecentWorkOrders(
  params: ListWorkOrdersParams = { limit: 5 }
) {
  return useQuery({
    queryKey: ["work-orders", "recent", params],
    queryFn: () => workOrdersApi.list(params),
  });
}

/** Dashboard‑summary KPI (used on officer / exec‑provider dashboards). */
export function useWorkOrderDashboardSummary() {
  return useQuery({
    queryKey: ["work-orders", "dashboard-summary"],
    queryFn: workOrdersApi.dashboardSummary,
  });
}

/** Generic work‑order list hook – feature‑branch addition. */
export const useWorkOrders = (params: WorkOrderFilterParams) => {
  return useQuery({
    queryKey: ["work-orders", params],
    queryFn: () => getWorkOrders(params),
    placeholderData: (prev) => prev,
  });
};