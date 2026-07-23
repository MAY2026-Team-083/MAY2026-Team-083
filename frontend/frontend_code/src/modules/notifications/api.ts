import { apiClient } from "@/lib/api-client";
import type { NotificationFilters, NotificationListResult, NotificationSummary } from "./types";

export const notificationsApi = {
  list: (filters: NotificationFilters) =>
    apiClient.get<NotificationListResult>("/notifications", { params: filters }).then((res) => res.data),

  summary: () =>
    apiClient.get<NotificationSummary>("/notifications/summary").then((res) => res.data),

  markRead: (notificationId: number) =>
    apiClient.patch<void>(`/notifications/${notificationId}/read`).then((res) => res.data),

  markAllRead: () =>
    apiClient.patch<void>("/notifications/read-all").then((res) => res.data),
};
