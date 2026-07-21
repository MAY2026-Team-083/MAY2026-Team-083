import type { AxiosResponse } from "axios";
import { apiClient } from "@/lib/api-client";
import type { ApiResponse, PaginatedResponse } from "@/types/api";
import type {
  ComplaintDetail,
  ComplaintFilter,
  ComplaintSummary,
  ComplaintTimelineEvent,
  CreateComplaintRequest,
  ReopenComplaintRequest,
  UpdateComplaintRequest,
} from "./types";

const COMPLAINTS_PATH = "/complaints";

const complaintPath = (complaintId: number) => `${COMPLAINTS_PATH}/${complaintId}`;
const complaintHistoryPath = (complaintId: number) => `${complaintPath(complaintId)}/history`;
const complaintReopenPath = (complaintId: number) => `${complaintPath(complaintId)}/reopen`;

async function unwrapResponse<T>(request: Promise<AxiosResponse<T>>): Promise<T> {
  const response = await request;
  return response.data;
}

/** Lists complaints using the documented filters and pagination query parameters. */
export async function getComplaints(
  filters: ComplaintFilter,
): Promise<PaginatedResponse<ComplaintSummary>> {
  return unwrapResponse(
    apiClient.get<PaginatedResponse<ComplaintSummary>>(COMPLAINTS_PATH, { params: filters }),
  );
}

/** Fetches one complaint by its numeric identifier. */
export async function getComplaintById(complaintId: number): Promise<ApiResponse<ComplaintDetail>> {
  return unwrapResponse(apiClient.get<ApiResponse<ComplaintDetail>>(complaintPath(complaintId)));
}

/** Creates a complaint, including its required inline location. */
export async function createComplaint(
  request: CreateComplaintRequest,
): Promise<ApiResponse<ComplaintDetail>> {
  return unwrapResponse(apiClient.post<ApiResponse<ComplaintDetail>>(COMPLAINTS_PATH, request));
}

/** Updates the citizen-editable fields of a complaint. */
export async function updateComplaint(
  complaintId: number,
  request: UpdateComplaintRequest,
): Promise<ApiResponse<ComplaintDetail>> {
  return unwrapResponse(
    apiClient.patch<ApiResponse<ComplaintDetail>>(complaintPath(complaintId), request),
  );
}

/** Returns the complete status-transition history for a complaint. */
export async function getComplaintHistory(
  complaintId: number,
): Promise<ApiResponse<ComplaintTimelineEvent[]>> {
  return unwrapResponse(
    apiClient.get<ApiResponse<ComplaintTimelineEvent[]>>(complaintHistoryPath(complaintId)),
  );
}

/** Reopens a closed complaint and returns the newly created linked complaint. */
export async function reopenComplaint(
  complaintId: number,
  request: ReopenComplaintRequest,
): Promise<ApiResponse<ComplaintDetail>> {
  return unwrapResponse(
    apiClient.post<ApiResponse<ComplaintDetail>>(complaintReopenPath(complaintId), request),
  );
}
