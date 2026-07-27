import { apiClient } from "@/lib/api-client";
import type { PaginatedResponse } from "@/types/api";
import type { ComplaintStatus, Priority } from "@/types/enums";
import type { ComplaintDashboardSummary, ComplaintListItem, OfficerDashboardSummary, ComplaintDetail, ComplaintTimelineEvent } from "./types";
import type { CreateComplaintRequest, UpdateComplaintRequest, ReopenComplaintRequest } from "./schemas";

export interface ListComplaintsParams {
  limit?:      number;
  page?:       number;
  pageSize?:   number;
  search?:     string;
  status?:     ComplaintStatus;
  priority?:   Priority | Priority[];
  categoryId?: number;
  ward?:       string;
  sortBy?:     string;
  sortOrder?:  "asc" | "desc";
}

/** Fetch a single complaint by its identifier. */
export const getComplaintById = (complaintId: number) =>
  apiClient.get<ComplaintDetail>(`/complaints/${complaintId}`).then((res) => res.data);

/** Fetch the status‑change history for a complaint. */
export const getComplaintHistory = (complaintId: number) =>
  apiClient
    .get<ComplaintTimelineEvent[]>(`/complaints/${complaintId}/history`)
    .then((res) => res.data);

/** Create a new complaint. */
export const createComplaint = (request: CreateComplaintRequest) =>
  apiClient.post<ComplaintDetail>('/complaints', request).then((res) => res.data);

/** Update an existing complaint. */
export const updateComplaint = (complaintId: number, request: UpdateComplaintRequest) =>
  apiClient.put<ComplaintDetail>(`/complaints/${complaintId}`, request).then((res) => res.data);

/** Reopen a closed complaint. */
export const reopenComplaint = (complaintId: number, request: ReopenComplaintRequest) =>
  apiClient.post<ComplaintDetail>(`/complaints/${complaintId}/reopen`, request).then((res) => res.data);

export const complaintsApi = {
  list: (params: ListComplaintsParams = {}) => {
    const { priority, ...rest } = params;
    const priorityParam = Array.isArray(priority)
      ? priority.join(",")
      : priority;
    return apiClient
      .get<PaginatedResponse<ComplaintListItem>>("/complaints", {
        params: { ...rest, priority: priorityParam },
      })
      .then((res) => res.data);
  },

  dashboardSummary: () =>
    apiClient.get<ComplaintDashboardSummary>("/complaints/dashboard-summary").then((res) => res.data),

  officerDashboardSummary: () =>
    apiClient.get<OfficerDashboardSummary>("/complaints/officer-dashboard-summary").then((res) => res.data),

  // reuse the named exports above
  getComplaintById,
  getComplaintHistory,
  createComplaint,
  updateComplaint,
  reopenComplaint,
};

