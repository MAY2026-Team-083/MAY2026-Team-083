import { apiClient } from "@/lib/api-client";
import { PaginatedResponse } from "@/types/api";
import { WorkOrder, WorkOrderFilterParams } from "./types";

export const getWorkOrders = async (params?: WorkOrderFilterParams): Promise<PaginatedResponse<WorkOrder>> => {
  const { data } = await apiClient.get<PaginatedResponse<WorkOrder>>("/work-orders", {
    params,
  });
  return data;
};
