import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ROUTES } from "@/config/routes";
import { useNotifications, useMarkNotificationAsRead, useMarkAllNotificationsAsRead } from "../hooks/useNotifications";
import type { NotificationFilter, Notification } from "../types";
import { NotificationType } from "@/types/enums";

export function NotificationsPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<NotificationFilter>({ page: 1, pageSize: 20, unreadOnly: false });
  
  const { data, isLoading } = useNotifications(filters);
  const markAsReadMutation = useMarkNotificationAsRead();
  const markAllAsReadMutation = useMarkAllNotificationsAsRead();

  const notifications = data?.data ?? [];
  const meta = data?.meta;

  const handleMarkAsRead = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    markAsReadMutation.mutate(id);
  };

  const handleMarkAllAsRead = () => {
    markAllAsReadMutation.mutate(undefined, {
      onSuccess: () => toast.success("All notifications marked as read"),
    });
  };

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification.notificationId);
    }

    if (notification.relatedEntityId) {
      if (
        notification.type === NotificationType.COMPLAINT_SUBMITTED ||
        notification.type === NotificationType.COMPLAINT_ASSIGNED ||
        notification.type === NotificationType.COMPLAINT_VERIFIED ||
        notification.type === NotificationType.COMPLAINT_CLOSED ||
        notification.type === NotificationType.PROGRESS_UPDATED
      ) {
        navigate(ROUTES.COMPLAINT_DETAIL.replace(":id", notification.relatedEntityId.toString()));
      } else if (notification.type === NotificationType.WORK_ORDER_CREATED) {
        navigate(ROUTES.WORK_ORDER_DETAIL.replace(":id", notification.relatedEntityId.toString()));
      }
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Intl.DateTimeFormat("en-US", {
        month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case NotificationType.COMPLAINT_SUBMITTED: return "add_circle";
      case NotificationType.COMPLAINT_ASSIGNED: return "assignment_ind";
      case NotificationType.WORK_ORDER_CREATED: return "build";
      case NotificationType.PROGRESS_UPDATED: return "trending_up";
      case NotificationType.COMPLAINT_VERIFIED: return "verified";
      case NotificationType.COMPLAINT_CLOSED: return "check_circle";
      case NotificationType.ESCALATION_GENERATED: return "warning";
      default: return "notifications";
    }
  };

  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-on-surface">Notifications</h1>
          <p className="text-body-md text-on-surface-variant mt-1">Stay updated with your latest alerts and activities.</p>
        </div>
        <div className="flex gap-4 items-center">
          <label className="flex items-center gap-2 cursor-pointer text-body-md text-on-surface">
            <input 
              type="checkbox"
              checked={filters.unreadOnly}
              onChange={(e) => setFilters(f => ({ ...f, unreadOnly: e.target.checked, page: 1 }))}
              className="w-4 h-4 text-primary rounded border-outline focus:ring-primary"
            />
            Unread only
          </label>
          <button
            onClick={handleMarkAllAsRead}
            disabled={markAllAsReadMutation.isPending || notifications.length === 0}
            className="px-4 py-2 bg-surface-container-high text-on-surface font-medium text-label-md rounded-md hover:bg-surface-container transition-colors disabled:opacity-50"
          >
            Mark all as read
          </button>
        </div>
      </header>

      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-24 bg-surface-variant rounded-lg"></div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-surface rounded-lg border border-outline-variant p-12 text-center flex flex-col items-center justify-center">
          <span className="material-symbols-outlined text-5xl text-outline mb-4 opacity-50">notifications_off</span>
          <h2 className="text-title-md font-semibold text-on-surface">No notifications found</h2>
          <p className="text-body-md text-on-surface-variant mt-2">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map(notification => (
            <div 
              key={notification.notificationId}
              onClick={() => handleNotificationClick(notification)}
              className={`flex items-start gap-4 p-4 rounded-lg border transition-colors cursor-pointer ${
                notification.isRead 
                  ? "bg-surface border-outline-variant hover:border-outline" 
                  : "bg-primary-container/10 border-primary/30 hover:border-primary"
              }`}
            >
              <div className={`p-2 rounded-full flex items-center justify-center ${
                notification.isRead ? "bg-surface-container-highest text-on-surface-variant" : "bg-primary text-on-primary"
              }`}>
                <span className="material-symbols-outlined text-[24px]">
                  {getNotificationIcon(notification.type)}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start gap-2">
                  <h3 className={`text-title-sm truncate ${notification.isRead ? "text-on-surface font-medium" : "text-on-surface font-bold"}`}>
                    {notification.title}
                  </h3>
                  <span className="text-label-sm text-on-surface-variant whitespace-nowrap">
                    {formatDate(notification.createdAt)}
                  </span>
                </div>
                <p className="text-body-sm text-on-surface-variant mt-1 line-clamp-2">
                  {notification.message}
                </p>
              </div>
              {!notification.isRead && (
                <button
                  onClick={(e) => handleMarkAsRead(e, notification.notificationId)}
                  className="p-1 rounded-full text-primary hover:bg-primary-container transition-colors"
                  title="Mark as read"
                >
                  <span className="material-symbols-outlined text-[20px]">check</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="flex justify-between items-center bg-surface p-4 rounded-lg border border-outline-variant">
          <span className="text-body-sm text-on-surface-variant">
            Page {meta.page} of {meta.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
              disabled={meta.page <= 1}
              className="px-3 py-1 border border-outline text-label-md rounded disabled:opacity-50"
            >
              Prev
            </button>
            <button
              onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
              disabled={meta.page >= meta.totalPages}
              className="px-3 py-1 border border-outline text-label-md rounded disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
