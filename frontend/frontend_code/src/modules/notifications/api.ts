import { apiClient as api } from "@/lib/api-client";
import type { PaginatedResponse, Envelope } from "@/types/api";
import type {
  Notification,
  NotificationFilter,
  NotificationFilters,
  NotificationListResult,
  NotificationSummary,
} from "./types";

const BASE_URL = "/notifications";

export async function getNotifications(
  params?: NotificationFilter
): Promise<PaginatedResponse<Notification>> {
  const response = await api.get<PaginatedResponse<Notification>>(BASE_URL, {
    params,
  });
  return response.data;
}

export async function getUnreadCount(): Promise<Envelope<{ count: number }>> {
  const response = await api.get<Envelope<{ count: number }>>(
    `${BASE_URL}/unread-count`
  );
  return response.data;
}

export async function markAsRead(
  notificationId: number
): Promise<void> {
  await api.patch(`${BASE_URL}/${notificationId}/read`);
}

export async function markAllAsRead(): Promise<void> {
  await api.post(`${BASE_URL}/mark-all-read`);
}

export const notificationsApi = {
  list: (filters?: NotificationFilters) =>
    api
      .get<NotificationListResult>("/notifications", { params: filters })
      .then((res) => res.data),

  summary: () =>
    api.get<Envelope<NotificationSummary>>("/notifications/summary").then((res) => res.data.data),

  markRead: (notificationId: number) =>
    api.patch<void>(`/notifications/${notificationId}/read`).then((res) => res.data),

  markAllRead: () =>
    api.post<void>("/notifications/mark-all-read").then((res) => res.data),
};