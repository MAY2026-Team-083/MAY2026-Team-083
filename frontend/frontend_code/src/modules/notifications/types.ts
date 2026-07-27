/* ──────────────────────────────────────────────────────────────────────────
   Notification Types – merged definition
   • Preserves the original legacy types (`NotificationItem`,
     `NotificationFilters`, `NotificationListResult`, `NotificationSummary`)
   • Adds the newer, richer types introduced by the feature branch:
        – `Notification` (full API shape)
        – `NotificationFilter` (extends generic pagination params and adds
          `unreadOnly`)
   • Imports the shared pagination type from `@/types/api`.
   ──────────────────────────────────────────────────────────────────────── */

import type { NotificationType } from "@/types/enums";
import type { PaginationParams } from "@/types/api";

export type NotificationChannel = "EMAIL" | "SMS" | "PUSH" | "IN_APP";

/* -------------------------------------------------------------------------
   Legacy API shape (used by older parts of the app)
   ----------------------------------------------------------------------- */
export interface NotificationItem {
  notificationId: number;
  complaintId?: number;
  eventType: NotificationType;
  channel: NotificationChannel;
  message: string;
  isRead: boolean;
  sentAt: string;
}

/** GET /notifications query params (legacy). */
export interface NotificationFilters {
  isRead?: boolean;
  eventType?: NotificationType;
  page?: number;
  pageSize?: number;
}

/** GET /notifications response (legacy). */
export interface NotificationListResult {
  data: NotificationItem[];
  meta: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}

/** GET /notifications/summary – unread total + breakdown by event type. */
export interface NotificationSummary {
  unreadCount: number;
  byType: Partial<Record<NotificationType, number>>;
}

/* -------------------------------------------------------------------------
   New API shape – used by the refactored notifications module (feature branch)
   ----------------------------------------------------------------------- */
export interface Notification {
  notificationId: number;
  userId: number;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  relatedEntityId?: number; // e.g., Complaint ID or Work Order ID
  createdAt: string;
}

/** Filter object for the new `getNotifications` endpoint. */
export interface NotificationFilter extends PaginationParams {
  unreadOnly?: boolean;
  eventType?: NotificationType;
}