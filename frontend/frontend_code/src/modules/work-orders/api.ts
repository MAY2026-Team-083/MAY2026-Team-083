import { apiClient } from "@/lib/api-client";
import type { PaginatedResponse } from "@/types/api";
import type {
  WorkOrderDashboardSummary,
  WorkOrderListItem,
} from "./types";
import type { WorkOrder, WorkOrderFilterParams } from "./types";

/* -------------------------------------------------------------------------
   Dev‑baseline API (dashboard widgets)
-------------------------------------------------------------------------- */
export interface ListWorkOrdersParams {
  limit?: number;
}

/** Minimal API used by the current dashboard. */
export const workOrdersApi = {
  /** List recent work orders (used by `useRecentWorkOrders`). */
  list: (params: ListWorkOrdersParams = {}) =>
    apiClient
      .get<PaginatedResponse<WorkOrderListItem>>("/work-orders", {
        params,
      })
      .then((res) => res.data),

  /** Dashboard KPI summary (used by `useWorkOrderDashboardSummary`). */
  dashboardSummary: () =>
    apiClient
      .get<WorkOrderDashboardSummary>("/work-orders/dashboard-summary")
      .then((res) => res.data),
};

/* -------------------------------------------------------------------------
   Feature‑branch full Work‑Order API
-------------------------------------------------------------------------- */

/** Get a paginated list of work orders with optional filter parameters. */
export const getWorkOrders = async (
  params?: WorkOrderFilterParams
): Promise<PaginatedResponse<WorkOrder>> => {
  const { data } = await apiClient.get<PaginatedResponse<WorkOrder>>(
    "/work-orders",
    { params }
  );
  return data;
};

/** Fetch a single work order by its ID. */
export const getWorkOrderById = async (id: string): Promise<WorkOrder> => {
  const { data } = await apiClient.get<{ data: WorkOrder }>(`/work-orders/${id}`);
  return data.data;
};

/** Create a new work order. */
export const createWorkOrder = async (
  payload: import("./schemas").CreateWorkOrderPayload
): Promise<WorkOrder> => {
  const { data } = await apiClient.post<{ data: WorkOrder }>(
    "/work-orders",
    payload
  );
  return data.data;
};

/** Upload proof of completion for a work order. */
export const uploadCompletionProof = async (
  id: string,
  formData: FormData
): Promise<WorkOrder> => {
  const { data } = await apiClient.post<{ data: WorkOrder }>(
    `/work-orders/${id}/completion-proof`,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } }
  );
  return data.data;
};

/** Verify a work order (e.g., mark as completed). */
export const verifyWorkOrder = async (
  id: string,
  payload: import("./schemas").VerifyWorkOrderPayload
): Promise<WorkOrder> => {
  const { data } = await apiClient.patch<{ data: WorkOrder }>(
    `/work-orders/${id}/verify`,
    payload
  );
  return data.data;
};

/** Retrieve the timeline / status‑updates for a work order. */
export const getWorkOrderTimeline = async (
  id: string
): Promise<import("./types").StatusUpdate[]> => {
  const { data } = await apiClient.get<{
    data: import("./types").StatusUpdate[];
  }>(`/work-orders/${id}/timeline`);
  return data.data;
};