import { apiClient } from "@/lib/api-client";
import { PaginatedResponse } from "@/types/api";
import { WorkOrder, WorkOrderFilterParams } from "./types";

export const getWorkOrders = async (params?: WorkOrderFilterParams): Promise<PaginatedResponse<WorkOrder>> => {
  const { data } = await apiClient.get<PaginatedResponse<WorkOrder>>("/work-orders", {
    params,
  });
  return data;
};

export const getWorkOrderById = async (id: string): Promise<WorkOrder> => {
  const { data } = await apiClient.get<{ data: WorkOrder }>(`/work-orders/${id}`);
  return data.data;
};

export const createWorkOrder = async (payload: import("./schemas").CreateWorkOrderPayload): Promise<WorkOrder> => {
  const { data } = await apiClient.post<{ data: WorkOrder }>("/work-orders", payload);
  return data.data;
};

export const uploadCompletionProof = async (id: string, formData: FormData): Promise<WorkOrder> => {
  const { data } = await apiClient.post<{ data: WorkOrder }>(`/work-orders/${id}/completion-proof`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data.data;
};

export const verifyWorkOrder = async (id: string, payload: import("./schemas").VerifyWorkOrderPayload): Promise<WorkOrder> => {
  const { data } = await apiClient.patch<{ data: WorkOrder }>(`/work-orders/${id}/verify`, payload);
  return data.data;
};

export const getWorkOrderTimeline = async (id: string): Promise<import("./types").StatusUpdate[]> => {
  const { data } = await apiClient.get<{ data: import("./types").StatusUpdate[] }>(`/work-orders/${id}/timeline`);
  return data.data;
};
