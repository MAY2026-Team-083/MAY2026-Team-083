import { apiClient as api } from "@/lib/api-client";
import type { PaginatedResponse, ApiResponse } from "@/types/api";
import type { Notification, NotificationFilter } from "./types";

const BASE_URL = "/api/v1/notifications";

export async function getNotifications(params: NotificationFilter): Promise<PaginatedResponse<Notification>> {
  const response = await api.get<PaginatedResponse<Notification>>(BASE_URL, { params });
  return response.data;
}

export async function getUnreadCount(): Promise<ApiResponse<{ count: number }>> {
  const response = await api.get<ApiResponse<{ count: number }>>(`${BASE_URL}/unread-count`);
  return response.data;
}

export async function markAsRead(notificationId: number): Promise<ApiResponse<void>> {
  const response = await api.patch<ApiResponse<void>>(`${BASE_URL}/${notificationId}/read`);
  return response.data;
}

export async function markAllAsRead(): Promise<ApiResponse<void>> {
  const response = await api.post<ApiResponse<void>>(`${BASE_URL}/mark-all-read`);
  return response.data;
}
