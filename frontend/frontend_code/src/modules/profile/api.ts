import { apiClient as api } from "@/lib/api-client";
import type { Envelope } from "@/types/api";
import type { UserProfile, UpdateProfileRequest, ChangePasswordRequest } from "./types";

export async function getProfile(): Promise<UserProfile> {
  const response = await api.get<Envelope<UserProfile>>("/users/me");
  return response.data.data;
}

export async function updateProfile(userId: number, request: UpdateProfileRequest): Promise<UserProfile> {
  const response = await api.patch<Envelope<UserProfile>>(`/users/${userId}`, request);
  return response.data.data;
}

export async function changePassword(userId: number, request: ChangePasswordRequest): Promise<void> {
  const { currentPassword, newPassword } = request;
  await api.patch(`/users/${userId}/password`, { currentPassword, newPassword });
}
