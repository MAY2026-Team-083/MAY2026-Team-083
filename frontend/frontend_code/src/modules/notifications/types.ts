import { type NotificationType } from "@/types/enums";
import type { PaginationParams } from "@/types/api";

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

export interface NotificationFilter extends PaginationParams {
  unreadOnly?: boolean;
}
