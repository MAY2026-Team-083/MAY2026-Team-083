/*
==========================================================
BACKEND INTEGRATION — COMPLAINTS MODULE

Purpose:
Public docket lookup, citizen complaint filing, officer triage/review, status history tracking, and complaint reopening.

API:
- GET /complaints (list & filter)
- POST /complaints (create)
- GET /complaints/{id} (detail)
- PATCH/PUT /complaints/{id} (update)
- GET /complaints/{id}/history (timeline events)
- POST /complaints/{id}/reopen (reopen closed complaint)
- POST /complaints/{id}/close (resolution closure)

React Query:
useComplaints, useComplaintDetail, useSubmitComplaint, useUpdateComplaint, useReopenComplaint

Request DTO:
CreateComplaintRequest, UpdateComplaintRequest, ReopenComplaintRequest, ListComplaintsParams

Response DTO:
PaginatedResponse<ComplaintListItem>, ComplaintDetail, ComplaintTimelineEvent[]

Expected Flow:
1. Citizen fills multi-step form -> POST /complaints -> receive docket number.
2. Officer views queue -> GET /complaints -> select row -> GET /complaints/{id}.
3. Verification completed -> POST /complaints/{id}/close -> status updated to CLOSED.

Cache Updates:
- invalidateQueries({ queryKey: ["complaints"] })
- invalidateQueries({ queryKey: ["complaints", complaintId] })

Authentication:
Public for /track and public lookup; Bearer Token Required for filing and officer review.

Permissions:
Citizen (File, Track, Reopen), Officer/Analyst (List, Review, Assign, Close)

Documentation:
docs/Project_docs_offical/05_List_of_APIs_with_Interface/03-complaint-management-apis.md
==========================================================
*/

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
