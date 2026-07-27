/* -------------------------------------------------------------------------
 * Notifications API – merged implementation
 *
 * The feature branch introduces versioned, typed helpers with a central
 * BASE_URL.  The dev branch exported an object `notificationsApi`.  To keep
 * compatibility we export both the new async functions and a wrapper object
 * matching the old shape.
 * ----------------------------------------------------------------------- */
import { apiClient as api } from "@/lib/api-client";
import type { PaginatedResponse, ApiResponse } from "@/types/api";
import type {
  Notification,
  NotificationFilter,
  NotificationFilters,
  NotificationListResult,
  NotificationSummary,
} from "./types";

/* Centralised endpoint prefix (used by the feature implementation). */
const BASE_URL = "/api/v1/notifications";

/* -------------------------------------------------------------------------
 * New, typed async helpers (preferred usage)
 * ----------------------------------------------------------------------- */
export async function getNotifications(
  params: NotificationFilter
): Promise<PaginatedResponse<Notification>> {
  const response = await api.get<PaginatedResponse<Notification>>(BASE_URL, {
    params,
  });
  return response.data;
}

/** Fetch count of unread notifications. */
export async function getUnreadCount(): Promise<ApiResponse<{ count: number }>> {
  const response = await api.get<ApiResponse<{ count: number }>>(
    `${BASE_URL}/unread-count`
  );
  return response.data;
}

/** Mark a single notification as read. */
export async function markAsRead(
  notificationId: number
): Promise<ApiResponse<void>> {
  const response = await api.patch<ApiResponse<void>>(
    `${BASE_URL}/${notificationId}/read`
  );
  return response.data;
}

/** Mark **all** notifications as read. */
export async function markAllAsRead(): Promise<ApiResponse<void>> {
  const response = await api.post<ApiResponse<void>>(
    `${BASE_URL}/mark-all-read`
  );
  return response.data;
}

/* -------------------------------------------------------------------------
 * Backwards‑compatible wrapper mimicking the original `notificationsApi`
 * object.  Existing consumers can continue to use `notificationsApi.list`,
 * `notificationsApi.summary`, etc., while new code should import the
 * functions above directly.
 * ----------------------------------------------------------------------- */
export const notificationsApi = {
  /** List notifications – returns the same shape as the old dev version. */
  list: (filters: NotificationFilters) =>
    api
      .get<NotificationListResult>("/notifications", { params: filters })
      .then((res) => res.data),

  /** Summary endpoint – unchanged from the dev branch. */
  summary: () =>
    api.get<NotificationSummary>("/notifications/summary").then((res) => res.data),

  /** Mark a single notification as read (old path). */
  markRead: (notificationId: number) =>
    api.patch<void>(`/notifications/${notificationId}/read`).then((res) => res.data),

  /** Mark all as read (old path). */
  markAllRead: () =>
    api.patch<void>("/notifications/read-all").then((res) => res.data),
};