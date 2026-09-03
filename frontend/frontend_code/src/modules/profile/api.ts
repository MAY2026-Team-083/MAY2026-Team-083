import { apiClient as api } from "@/lib/api-client";
import type { Envelope } from "@/types/api";
import type {
  UserProfile,
  UpdateProfileRequest,
  QuickStats,
  UserActivityLog,
  SystemFeedbackRequest,
  SystemFeedbackResponse,
  RolePermissionsResponse,
} from "./types";

export async function getProfile(): Promise<UserProfile> {
  const response = await api.get<Envelope<UserProfile>>("/users/me");
  return response.data.data;
}

export async function updateProfile(userId: number, request: UpdateProfileRequest): Promise<UserProfile> {
  const response = await api.patch<Envelope<UserProfile>>(`/users/${userId}`, request);
  return response.data.data;
}

export async function getMyStats(): Promise<QuickStats> {
  const response = await api.get<Envelope<QuickStats>>("/users/me/stats");
  return response.data.data;
}

export async function getMyActivity(): Promise<UserActivityLog[]> {
  const response = await api.get<Envelope<UserActivityLog[]>>("/users/me/activity");
  return response.data.data;
}

export async function submitFeedback(request: SystemFeedbackRequest): Promise<SystemFeedbackResponse> {
  const response = await api.post<Envelope<SystemFeedbackResponse>>("/users/me/feedback", request);
  return response.data.data;
}

export async function getMyPermissions(): Promise<RolePermissionsResponse> {
  const response = await api.get<Envelope<RolePermissionsResponse>>("/users/me/permissions");
  return response.data.data;
}

export async function changePassword(
  userId: number,
  request: { currentPassword?: string; newPassword?: string }
): Promise<void> {
  await api.post(`/users/${userId}/password`, request);
}
