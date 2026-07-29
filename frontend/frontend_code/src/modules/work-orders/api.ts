/*
==========================================================
BACKEND INTEGRATION — WORK ORDERS MODULE

Purpose:
Officer work order creation, field provider status updates, completion proof upload, verification review, and batch operations.

API:
- POST /assignments/{id}/work-orders or /work-orders (create)
- GET /work-orders (list & filter)
- GET /work-orders/{id} (detail)
- POST /work-orders/{id}/completion-proof (upload images)
- POST/PATCH /work-orders/{id}/verify (verify & approve/return)
- POST /work-order-batches (batch operations)

React Query:
useWorkOrders, useWorkOrderDetail, useCreateWorkOrder, useVerifyWorkOrder, useUploadCompletionProof

Request DTO:
CreateWorkOrderPayload, VerifyWorkOrderPayload, WorkOrderFilterParams

Response DTO:
PaginatedResponse<WorkOrder>, WorkOrder, StatusUpdate[]

Expected Flow:
1. Officer reviews complaint -> POST /work-orders -> WO status = SCHEDULED.
2. Exec Provider uploads photos -> POST /work-orders/{id}/completion-proof -> status = COMPLETED.
3. Officer inspects AI/photo comparison -> POST /work-orders/{id}/verify -> status = VERIFIED -> Complaint CLOSED.

Cache Updates:
- invalidateQueries({ queryKey: ["work-orders"] })
- invalidateQueries({ queryKey: ["work-orders", id] })

Authentication:
Bearer Token Required

Permissions:
Officer (Create, List, Verify), Execution Provider (Assigned List, Proof Upload, Progress Update)

Documentation:
docs/Project_docs_offical/05_List_of_APIs_with_Interface/08-work-order-management-apis.md
==========================================================
*/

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