import { apiClient } from "@/lib/api-client";
import type { Envelope } from "@/types/api";
import { uploadComplaintMedia } from "./api";

export interface MediaResponse {
  mediaId: number;
  complaintId: number;
  mediaUrl?: string | null;
  mediaType: string;
  uploadedAt: string;
  uploadedBy?: number | null;
}

export const mediaApi = {
  uploadMedia: (
    complaintId: number,
    file: File,
    mediaType: string,
    remarks?: string,
    onProgress?: (percent: number) => void,
  ) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("mediaType", mediaType);
    if (remarks) formData.append("remarks", remarks);
    return uploadComplaintMedia(complaintId, formData, onProgress);
  },

  listMediaForComplaint: (complaintId: number) =>
    apiClient.get<Envelope<MediaResponse[]>>(`/complaints/${complaintId}/media`).then((res) => res.data.data),

  getMediaById: (mediaId: number) =>
    apiClient.get<Envelope<MediaResponse>>(`/media/${mediaId}`).then((res) => res.data.data),

  deleteMedia: (mediaId: number) =>
    apiClient.delete(`/media/${mediaId}`).then((res) => res.data),
};
