import { apiClient as api } from "@/lib/api-client";
import type { ApiResponse } from "@/types/api";
import type { UserProfile, UpdateProfileRequest, ChangePasswordRequest } from "./types";

const BASE_URL = "/api/v1/profile";

export async function getProfile(): Promise<ApiResponse<UserProfile>> {
  const response = await api.get<ApiResponse<UserProfile>>(BASE_URL);
  return response.data;
}

export async function updateProfile(request: UpdateProfileRequest): Promise<ApiResponse<UserProfile>> {
  const response = await api.put<ApiResponse<UserProfile>>(BASE_URL, request);
  return response.data;
}

export async function changePassword(request: ChangePasswordRequest): Promise<ApiResponse<void>> {
  const response = await api.post<ApiResponse<void>>(`${BASE_URL}/password`, request);
  return response.data;
}
