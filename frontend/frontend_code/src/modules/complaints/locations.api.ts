import { apiClient } from "@/lib/api-client";
import type { Envelope } from "@/types/api";

export interface LocationInput {
  latitude: number;
  longitude: number;
  address?: string;
  ward?: string;
  district?: string;
  city?: string;
  state?: string;
  isGpsCaptured: boolean;
}

export interface LocationResponse {
  locationId: number;
  complaintId?: number;
  latitude: number;
  longitude: number;
  address?: string;
  ward?: string;
  district?: string;
  city?: string;
  state?: string;
  isGpsCaptured?: boolean;
}

export const locationsApi = {
  getComplaintLocation: (complaintId: number) =>
    apiClient.get<Envelope<LocationResponse>>(`/complaints/${complaintId}/location`).then((res) => res.data.data),

  updateComplaintLocation: (complaintId: number, data: LocationInput) =>
    apiClient.put<Envelope<LocationResponse>>(`/complaints/${complaintId}/location`, data).then((res) => res.data.data),

  reverseGeocode: (latitude: number, longitude: number) =>
    apiClient.post<Envelope<{ address?: string | null; ward?: string | null; district?: string | null; city?: string | null; state?: string | null }>>("/locations/reverse-geocode", { latitude, longitude }).then((res) => res.data.data),

  validateLocation: (ward: string, district: string) =>
    apiClient.post<Envelope<{ valid: boolean; reason?: string }>>("/locations/validate", { ward, district }).then((res) => res.data.data),
};
