import { apiClient } from "@/lib/api-client";
import type { PaginatedResponse } from "@/types/api";

import type {
  WorkOrder,
  WorkOrderDashboardSummary,
  WorkOrderFilterParams,
  WorkOrderListItem,
  StatusUpdate,
} from "./types";

import type {
  CreateWorkOrderPayload,
  VerifyWorkOrderPayload,
} from "./schemas";

/* -------------------------------------------------------------------------
   Dashboard API
-------------------------------------------------------------------------- */

export interface ListWorkOrdersParams {
  limit?: number;
}

export const workOrdersApi = {
  list: (params: ListWorkOrdersParams = {}) =>
    apiClient
      .get<PaginatedResponse<WorkOrderListItem>>("/work-orders", {
        params,
      })
      .then((res) => res.data),

  dashboardSummary: () =>
    apiClient
      .get<WorkOrderDashboardSummary>("/work-orders/dashboard-summary")
      .then((res) => res.data),
};

/* -------------------------------------------------------------------------
   Full Work Order API
-------------------------------------------------------------------------- */

export const getWorkOrders = async (
  params?: WorkOrderFilterParams
): Promise<PaginatedResponse<WorkOrder>> => {
  const { data } = await apiClient.get<PaginatedResponse<WorkOrder>>(
    "/work-orders",
    { params }
  );
  return data;
};

export const getWorkOrderById = async (
  id: string
): Promise<WorkOrder> => {
  const { data } = await apiClient.get<{ data: WorkOrder }>(
    `/work-orders/${id}`
  );
  return data.data;
};

export const createWorkOrder = async (
  payload: CreateWorkOrderPayload
): Promise<WorkOrder> => {
  const { data } = await apiClient.post<{ data: WorkOrder }>(
    "/work-orders",
    payload
  );
  return data.data;
};

export const uploadCompletionProof = async (
  id: string,
  formData: FormData
): Promise<WorkOrder> => {
  const { data } = await apiClient.post<{ data: WorkOrder }>(
    `/work-orders/${id}/completion-proof`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return data.data;
};

export const verifyWorkOrder = async (
  id: string,
  payload: VerifyWorkOrderPayload
): Promise<WorkOrder> => {
  const { data } = await apiClient.patch<{ data: WorkOrder }>(
    `/work-orders/${id}/verify`,
    payload
  );

  return data.data;
};

export const getWorkOrderTimeline = async (
  id: string
): Promise<StatusUpdate[]> => {
  const { data } = await apiClient.get<{ data: StatusUpdate[] }>(
    `/work-orders/${id}/timeline`
  );

  return data.data;
};