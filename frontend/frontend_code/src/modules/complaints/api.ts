import { apiClient } from "@/lib/api-client";
import type { PaginatedResponse, Envelope } from "@/types/api";
import type { ComplaintStatus, PriorityLevel } from "@/types/enums";
import type {
  ComplaintDashboardSummary,
  OfficerDashboardSummary,
  DailyComplaintVolumeItem,
  ComplaintListItem,
  ComplaintDetail,
  ComplaintResponse,
  ComplaintTimelineEvent,
  IssueTypeResponse,
  ComplaintAnalysisResponse,
  ComplaintDuplicateCheckResponse,
  ComplaintReinforceResponse,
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
  department?: string;
  dateFrom?:   string;
  dateTo?:     string;
  slaStatus?:  string;
  needsAssignment?: boolean;
  sortBy?:     string;
  sortOrder?:  "asc" | "desc";
}




/** Fetch a single complaint by its identifier. */
export const getComplaintById = (complaintId: number) =>
  apiClient.get<Envelope<ComplaintResponse>>(`/complaints/${complaintId}`).then((res) => res.data.data as unknown as ComplaintDetail);

/** Fetch a single complaint by its docket number. */
export const getComplaintByDocket = (docketNumber: string) =>
  apiClient
    .get<Envelope<ComplaintResponse>>(`/complaints/by-docket/${encodeURIComponent(docketNumber)}`)
    .then((res) => res.data.data as unknown as ComplaintDetail);

/** Generate AI Case Summary for a complaint. */
export const generateAiSummary = (identifier: string | number) =>
  apiClient
    .post<Envelope<ComplaintResponse>>(`/complaints/${encodeURIComponent(identifier)}/generate-ai-summary`)
    .then((res) => res.data.data as unknown as ComplaintDetail);

/** Fetch the status‑change history for a complaint. */
export const getComplaintHistory = (complaintId: number) =>
  apiClient
    .get<Envelope<ComplaintTimelineEvent[]>>(`/complaints/${complaintId}/history`)
    .then((res) => res.data.data);

/** Export a complaint PDF report by numeric ID or docket string. */
export const exportComplaintPDF = (identifier: string | number) =>
  apiClient
    .get(`/complaints/${encodeURIComponent(identifier)}/export`, { responseType: "blob" })
    .then((res) => res.data as Blob);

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


export const getIssueTypes = (categoryId?: number) => {
  const url = categoryId ? `/categories/${categoryId}/issue-types` : "/categories/issue-types";
  return apiClient.get<Envelope<IssueTypeResponse[]>>(url).then((res) => res.data.data);
};

export interface ReverseGeocodeResponse {
  address: string | null;
  ward: string | null;
  district: string | null;
}

export interface ValidateLocationResponse {
  valid: boolean;
  reason?: string;
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<ReverseGeocodeResponse> {
  const res = await apiClient.post<Envelope<ReverseGeocodeResponse>>("/locations/reverse-geocode", {
    latitude,
    longitude,
  });
  return res.data.data;
}

export async function validateLocation(
  latitude: number,
  longitude: number,
  address: string,
  ward: string,
  district: string
): Promise<ValidateLocationResponse> {
  const res = await apiClient.post<Envelope<ValidateLocationResponse>>("/locations/validate", {
    latitude,
    longitude,
    address,
    ward,
    district,
  });
  return res.data.data;
}

export const complaintsApi = {
  getCategories,
  getIssueTypes,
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

  dashboardSummary: () =>
    apiClient.get<Envelope<ComplaintDashboardSummary>>("/complaints/dashboard-summary").then((res) => res.data.data),

  officerDashboardSummary: () =>
    apiClient.get<Envelope<OfficerDashboardSummary>>("/complaints/officer-dashboard-summary").then((res) => res.data.data),

  getOfficerComplaintVolume: () =>
    apiClient.get<Envelope<DailyComplaintVolumeItem[] | { data: DailyComplaintVolumeItem[] }>>("/analytics/complaint-volume").then((res) => {
      const raw = res.data.data;
      if (Array.isArray(raw)) return raw;
      if (raw && typeof raw === "object" && "data" in raw && Array.isArray(raw.data)) {
        return raw.data.map((item: any) => ({
          date: item.date || item.period || "",
          day: item.day || item.period || "",
          count: typeof item.count === "number" ? item.count : (item.currentYear || 0),
          submitted: item.submitted || item.currentYear || 0,
        }));
      }
      return [];
    }),


  downloadOfficerDashboardPdf: async () => {
    const response = await apiClient.get<Blob>("/complaints/officer-dashboard-pdf", {
      responseType: "blob",
    });
    const blob = new Blob([response.data], { type: "application/pdf" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "CivicSaathi_Department_Governance_Report.pdf");
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },


  getComplaintById,
  getComplaintHistory,
  createComplaint,
  updateComplaint,
  update: (complaintId: number, body: Partial<{ title: string; description: string; categoryId: number; issueTypeId: number; ward: string }>) =>
    apiClient.patch<Envelope<ComplaintResponse>>(`/complaints/${complaintId}`, body).then((res) => res.data.data),
  reopenComplaint,
  confirmComplaint,
  closeComplaint,
  uploadComplaintMedia,
  reverseGeocode,
  validateLocation,
  getWards: () =>
    apiClient
      .get<Envelope<Array<{ wardId: number; wardName: string; wardCode: string; district: string }>>>("/locations/wards")
      .then((res) => res.data.data),
  analyzeComplaint: (formData: FormData) =>
    apiClient
      .post<Envelope<ComplaintAnalysisResponse>>("/ai/analyze-complaint", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((res) => res.data.data),
  checkDuplicates: (data: { categoryId: number; issueTypeId: number; latitude: number; longitude: number; title?: string; description?: string }) =>
    apiClient
      .post<Envelope<ComplaintDuplicateCheckResponse>>("/complaints/check-duplicates", data)
      .then((res) => res.data.data),
  reinforceComplaint: (data: { parentComplaintId: number; description?: string; latitude?: number; longitude?: number }) =>
    apiClient
      .post<Envelope<ComplaintReinforceResponse>>("/complaints/reinforce", data)
      .then((res) => res.data.data),
  assignComplaint: (
    complaintId: number,
    data: { wardId: number; priority: string; departmentId: number; categoryId?: number; executionProviderId?: number; verificationConfirmed: boolean; notes?: string }
  ) =>
    apiClient
      .post<Envelope<ComplaintResponse>>(`/complaints/${complaintId}/assign`, data)
      .then((res) => res.data.data),

  exportComplaints: async (params: ListComplaintsParams & { format: "pdf" | "csv" }) => {

    const response = await apiClient.get("/complaints/export", {
      params,
      responseType: "blob",
    });
    const contentType = String(response.headers["content-type"] || (params.format === "csv" ? "text/csv" : "application/pdf"));
    const blob = new Blob([response.data], { type: contentType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;

    const disposition = response.headers["content-disposition"] ? String(response.headers["content-disposition"]) : undefined;
    let filename = `CivicSaathi_Complaints_Report.${params.format}`;
    if (disposition && disposition.includes("filename=")) {

      const match = disposition.match(/filename="?([^";]+)"?/);
      if (match && match[1]) {
        filename = match[1];
      }
    }

    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  exportComplaintPDF,
  generateAiSummary,

  flagComplaint: (identifier: string | number, data: { category: string; details?: string; reason?: string }) =>
    apiClient
      .post<Envelope<{ flagId: number; message: string }>>(`/complaints/${encodeURIComponent(identifier)}/flag`, data)
      .then((res) => res.data.data),
  submitGovernanceFeedback: (
    identifier: string | number,
    data: { isAccurate: boolean; reasonCategory?: string; details?: string; comments?: string }
  ) =>
    apiClient
      .post<Envelope<{ feedbackId: number; message: string }>>(`/complaints/${encodeURIComponent(identifier)}/feedback`, data)
      .then((res) => res.data.data),
  escalateComplaint: (identifier: string | number) =>
    apiClient
      .post<Envelope<{ complaintId: number; isEscalated: boolean; message: string }>>(`/complaints/${encodeURIComponent(identifier)}/escalate`)
      .then((res) => res.data.data),
  updateComplaintWard: (identifier: string | number, data: { wardId: number }) =>
    apiClient
      .patch<Envelope<ComplaintResponse>>(`/complaints/${encodeURIComponent(identifier)}/ward`, data)
      .then((res) => res.data.data),
};
