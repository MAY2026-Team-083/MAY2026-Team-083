import type { NotificationType } from "@/types/enums";

export type NotificationChannel = "EMAIL" | "SMS" | "PUSH" | "IN_APP";

/** One row of GET /notifications — the recipient's own activity feed. */
export interface NotificationItem {
  notificationId: number;
  complaintId?:   number;
  eventType:      NotificationType;
  channel:        NotificationChannel;
  message:        string;
  isRead:         boolean;
  sentAt:         string;
}

/** GET /notifications query params. */
export interface NotificationFilters {
  isRead?:    boolean;
  eventType?: NotificationType;
  page?:      number;
  pageSize?:  number;
}

export interface NotificationListResult {
  data: NotificationItem[];
  meta: { page: number; pageSize: number; totalItems: number; totalPages: number };
}

/** GET /notifications/summary — unread total + breakdown by event type, powers the top strip. */
export interface NotificationSummary {
  unreadCount: number;
  byType:      Partial<Record<NotificationType, number>>;
}
