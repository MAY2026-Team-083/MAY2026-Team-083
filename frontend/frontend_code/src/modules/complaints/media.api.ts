import { apiClient } from "@/lib/api-client";
import type { Envelope } from "@/types/api";

export interface MediaResponse {
  mediaId: number;
  complaintId: number;
  mediaType: string;
  fileUrl: string;
  filename?: string;
  contentType?: string;
  remarks?: string;
  uploadedAt: string;
}

export const mediaApi = {
  uploadMedia: (complaintId: number, file: File, mediaType: string, remarks?: string) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("mediaType", mediaType);
    if (remarks) formData.append("remarks", remarks);
    return apiClient
      .post<Envelope<MediaResponse>>(`/complaints/${complaintId}/media`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((res) => res.data.data);
  },

  listMediaForComplaint: (complaintId: number) =>
    apiClient.get<Envelope<MediaResponse[]>>(`/complaints/${complaintId}/media`).then((res) => res.data.data),

  getMediaById: (mediaId: number) =>
    apiClient.get<Envelope<MediaResponse>>(`/media/${mediaId}`).then((res) => res.data.data),

  deleteMedia: (mediaId: number) =>
    apiClient.delete(`/media/${mediaId}`).then((res) => res.data),
};
