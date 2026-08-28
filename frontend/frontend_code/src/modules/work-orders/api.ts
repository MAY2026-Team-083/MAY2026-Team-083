import { apiClient } from "@/lib/api-client";
import type { PaginatedResponse, Envelope } from "@/types/api";
import type {
  WorkOrder,
  WorkOrderResponse,
  WorkOrderFilterParams,
  WorkOrderListItem,
  StatusUpdate,
  OperationalTemplate,
} from "./types";


export interface CreateWorkOrderPayload {
  executionProviderId: number;
  scheduledDate?: string;
  completionDeadline?: string;
  instructions?: string;
}

export interface UpdateWorkOrderPayload {
  workStatus?: string;
  scheduledDate?: string;
}

export interface VerifyWorkOrderPayload {
  remarks?: string;
}

export interface ReturnWorkOrderPayload {
  remarks: string;
}

export interface VerificationResponse {
  verificationId: number;
  workOrderId?: number;
  complaintId: number;
  beforeEvidenceId?: number;
  afterEvidenceId?: number;
  finalDecision: string;
  decidedBy?: number;
  decidedAt?: string;
  createdAt: string;
}

export type ListWorkOrdersParams = WorkOrderFilterParams;

export const workOrdersApi = {
  list: (params: WorkOrderFilterParams = {}) =>
    apiClient
      .get<PaginatedResponse<WorkOrderResponse>>("/work-orders", { params })
      .then((res) => res.data as unknown as PaginatedResponse<WorkOrderListItem>),

  dashboardSummary: () =>
    apiClient
      .get<Envelope<any>>("/work-orders/dashboard-summary")
      .then((res) => res.data.data),

  listExecutionProviders: (departmentId?: number) =>
    apiClient
      .get<Envelope<any[]>>("/users/execution-providers", { params: departmentId ? { departmentId } : {} })
      .then((res) => res.data.data),

  getOperationalTemplates: (params?: {
    complaintId?: number;
    issueTypeId?: number;
    categoryId?: number;
    departmentId?: number;
    departmentName?: string;
  }) =>
    apiClient
      .get<Envelope<OperationalTemplate[]>>("/work-orders/operational-templates", {
        params,
      })
      .then((res) => res.data.data),




  getById: (id: number | string) =>
    apiClient
      .get<Envelope<WorkOrderResponse>>(`/work-orders/${id}`)
      .then((res) => res.data.data as unknown as WorkOrder),

  create: (assignmentId: number | string, payload: CreateWorkOrderPayload) => {
    const body = {
      executionProviderId: Number(payload.executionProviderId),
      scheduledDate: payload.scheduledDate,
      completionDeadline: payload.completionDeadline,
      instructions: payload.instructions,
    };
    return apiClient
      .post<Envelope<WorkOrderResponse>>(`/assignments/${assignmentId}/work-orders`, body)
      .then((res) => res.data.data as unknown as WorkOrder);
  },

  update: (id: number | string, payload: UpdateWorkOrderPayload) =>
    apiClient
      .patch<Envelope<WorkOrderResponse>>(`/work-orders/${id}`, payload)
      .then((res) => res.data.data as unknown as WorkOrder),

  uploadCompletionProof: (id: number | string, formData: FormData) =>
    apiClient
      .post<Envelope<VerificationResponse>>(`/work-orders/${id}/completion-proof`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((res) => res.data.data),

  getVerification: (id: number | string) =>
    apiClient
      .get<Envelope<VerificationResponse>>(`/work-orders/${id}/verification`)
      .then((res) => res.data.data),

  verify: (id: number | string, payload: VerifyWorkOrderPayload = {}) =>
    apiClient
      .post<Envelope<VerificationResponse>>(`/work-orders/${id}/verify`, payload)
      .then((res) => res.data.data),

  returnWorkOrder: (id: number | string, payload: ReturnWorkOrderPayload) =>
    apiClient
      .post<Envelope<VerificationResponse>>(`/work-orders/${id}/return`, payload)
      .then((res) => res.data.data),
};

export const getWorkOrders = workOrdersApi.list;
export const getWorkOrderById = workOrdersApi.getById;
export const createWorkOrder = workOrdersApi.create;
export const uploadCompletionProof = workOrdersApi.uploadCompletionProof;
export const verifyWorkOrder = workOrdersApi.verify;

export const getWorkOrderTimeline = async (_id: string | number): Promise<StatusUpdate[]> => {
  return [];
};