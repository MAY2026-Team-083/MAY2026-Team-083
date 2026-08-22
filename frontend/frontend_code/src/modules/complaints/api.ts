import { apiClient } from "@/lib/api-client";
import type { PaginatedResponse, Envelope } from "@/types/api";
import type { ComplaintStatus, PriorityLevel } from "@/types/enums";
import type {
  ComplaintDashboardSummary,
  OfficerDashboardSummary,
  ComplaintListItem,
  ComplaintDetail,
  ComplaintResponse,
  ComplaintTimelineEvent,
} from "./types";
import type { CreateComplaintRequest, UpdateComplaintRequest, ReopenComplaintRequest } from "./schemas";
import type { MediaResponse } from "./media.api";

export interface ListComplaintsParams {
  limit?:      number;
  page?:       number;
  pageSize?:   number;
  search?:     string;
  status?:     ComplaintStatus;
  priority?:   PriorityLevel | PriorityLevel[];
  categoryId?: number;
  ward?:       string;
  citizenId?:  number;
  departmentId?: number;
  dateFrom?:   string;
  dateTo?:     string;
  sortBy?:     string;
  sortOrder?:  "asc" | "desc";
}

/** Fetch a single complaint by its identifier. */
export const getComplaintById = (complaintId: number) =>
  apiClient.get<Envelope<ComplaintResponse>>(`/complaints/${complaintId}`).then((res) => res.data.data as unknown as ComplaintDetail);

/** Fetch the status‑change history for a complaint. */
export const getComplaintHistory = (complaintId: number) =>
  apiClient
    .get<Envelope<ComplaintTimelineEvent[]>>(`/complaints/${complaintId}/history`)
    .then((res) => res.data.data);

/** Create a new complaint. */
export const createComplaint = (data: CreateComplaintRequest) =>
  apiClient.post<Envelope<ComplaintResponse>>("/complaints", data).then((res) => res.data.data as unknown as ComplaintDetail);

/** Update an existing complaint. */
export const updateComplaint = (complaintId: number, request: UpdateComplaintRequest) =>
  apiClient.patch<Envelope<ComplaintResponse>>(`/complaints/${complaintId}`, request).then((res) => res.data.data as unknown as ComplaintDetail);

/** Reopen a closed complaint. */
export const reopenComplaint = (complaintId: number, request: ReopenComplaintRequest) =>
  apiClient.post<Envelope<ComplaintResponse>>(`/complaints/${complaintId}/reopen`, request).then((res) => res.data.data as unknown as ComplaintDetail);

/** Confirm a submitted complaint (Officer). */
export const confirmComplaint = (complaintId: number, remarks?: string) =>
  apiClient.post<Envelope<ComplaintResponse>>(`/complaints/${complaintId}/confirm`, { remarks }).then((res) => res.data.data as unknown as ComplaintDetail);

/** Close a verified complaint (Officer). */
export const closeComplaint = (complaintId: number) =>
  apiClient.post<Envelope<{ complaintId: number; status: string }>>(`/complaints/${complaintId}/close`).then((res) => res.data.data as unknown as ComplaintDetail);

export interface CategoryResponse {
  categoryId: number;
  categoryName: string;
}

export const getCategories = () =>
  apiClient.get<Envelope<CategoryResponse[]>>("/categories").then((res) => res.data.data);

/** Upload attachments (photos, videos, audio, PDF) for a complaint. */
export const uploadComplaintMedia = (
  complaintId: number,
  formData: FormData,
  onProgress?: (percent: number) => void,
) =>
  apiClient
    .post<Envelope<MediaResponse>>(`/complaints/${complaintId}/media`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (event) => {
        if (!onProgress || !event.total) return;
        onProgress(Math.round((event.loaded / event.total) * 100));
      },
    })
    .then((res) => res.data.data);


export const complaintsApi = {
  getCategories,
  list: (params: ListComplaintsParams = {}) => {
    const { priority, ...rest } = params;
    const priorityParam = Array.isArray(priority) ? priority.join(",") : priority;
    return apiClient
      .get<PaginatedResponse<ComplaintResponse>>("/complaints", {
        params: { ...rest, priority: priorityParam },
      })
      .then((res) => res.data as unknown as PaginatedResponse<ComplaintListItem>);
  },

  listMy: (params: ListComplaintsParams = {}) => {
    return apiClient
      .get<PaginatedResponse<ComplaintResponse>>("/complaints/my", { params })
      .then((res) => res.data as unknown as PaginatedResponse<ComplaintListItem>);
  },

  dashboardSummary: (latitude?: number, longitude?: number) => {
    const params = latitude !== undefined && longitude !== undefined ? { latitude, longitude } : undefined;
    return apiClient
      .get<Envelope<ComplaintDashboardSummary>>("/complaints/dashboard-summary", { params })
      .then((res) => res.data.data);
  },

  officerDashboardSummary: () =>
    apiClient.get<Envelope<OfficerDashboardSummary>>("/complaints/officer-dashboard-summary").then((res) => res.data.data),

  getComplaintById,
  getComplaintHistory,
  createComplaint,
  updateComplaint,
  reopenComplaint,
  confirmComplaint,
  closeComplaint,
  uploadComplaintMedia,
};
