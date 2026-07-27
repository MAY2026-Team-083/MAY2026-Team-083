/* ──────────────────────────────────────────────────────────────────────────
   Notifications Page – merged implementation
   • Retains the original statistic‑card view (uses the legacy
     `useNotificationSummary` hook).
   • Uses the newer, paginated notification list (`useNotifications`) and
     unread‑count hook (`useUnreadNotificationCount`).
   • Supports the richer UI introduced in the feature branch:
        – “Unread only” toggle
        – Event‑type filter
        – Pagination controls
        – Navigation to related entities
        – Toast feedback when marking all as read
   • Back‑wards compatibility: the legacy mutation hooks (`useMarkNotificationRead`,
     `useMarkAllNotificationsRead`) remain available but are no longer used.
   ----------------------------------------------------------------─────── */ 

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { PageHeader } from "@/components/page/PageHeader";
import { StatCard } from "@/components/page/StatCard";
import { Select } from "@/components/ui/Select";
import { NotificationType } from "@/types/enums";
import { ROUTES } from "@/config/routes";

import {
  // New, paginated hooks
  useNotifications,
  useUnreadNotificationCount,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
  // Legacy summary hook (kept for the top‑strip stats)
  useNotificationSummary,
} from "../hooks/useNotifications";

import type {
  NotificationFilter,
  Notification,
} from "../types";

/* ──────────────────────────────────────────────────────────────────────── */
const PAGE_SIZE = 20;

const EVENT_LABELS: Record<NotificationType, string> = {
  [NotificationType.COMPLAINT_SUBMITTED]: "Complaint Submitted",
  [NotificationType.COMPLAINT_ASSIGNED]:  "Complaint Assigned",
  [NotificationType.WORK_ORDER_CREATED]: "Work Order Created",
  [NotificationType.PROGRESS_UPDATED]:   "Progress Updated",
  [NotificationType.COMPLAINT_VERIFIED]: "Complaint Verified",
  [NotificationType.COMPLAINT_CLOSED]:   "Complaint Closed",
  [NotificationType.ESCALATION_GENERATED]: "Escalation Generated",
};

/* ──────────────────────────────────────────────────────────────────────── */
export function NotificationsPage() {
  const navigate = useNavigate();

  /* ---------- filters (page, size, unread flag, event type) ---------- */
  const [filters, setFilters] = useState<NotificationFilter>({
    page: 1,
    pageSize: PAGE_SIZE,
    unreadOnly: false,
    eventType: undefined,
  });

  /* ---------- data fetching ---------------------------------------- */
  const { data: summary } = useNotificationSummary();                // legacy summary (stats)
  const { data, isLoading } = useNotifications(filters);           // paginated list
  const unreadCountQuery = useUnreadNotificationCount();           // live unread count

  const notifications = data?.data ?? [];
  const meta = data?.meta;

  /* ---------- mutations -------------------------------------------- */
  const markAsReadMutation = useMarkNotificationAsRead();
  const markAllAsReadMutation = useMarkAllNotificationsAsRead();

  /* ---------- UI helpers ------------------------------------------ */
  const formatDate = (dateStr: string) => {
    try {
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(dateStr));
    } catch {
      return dateStr;
    }
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case NotificationType.COMPLAINT_SUBMITTED:  return "add_circle";
      case NotificationType.COMPLAINT_ASSIGNED:   return "assignment_ind";
      case NotificationType.WORK_ORDER_CREATED:  return "build";
      case NotificationType.PROGRESS_UPDATED:    return "trending_up";
      case NotificationType.COMPLAINT_VERIFIED:  return "verified";
      case NotificationType.COMPLAINT_CLOSED:    return "check_circle";
      case NotificationType.ESCALATION_GENERATED:return "warning";
      default:                                    return "notifications";
    }
  };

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
        navigate(
          ROUTES.COMPLAINT_DETAIL.replace(
            ":id",
            notification.relatedEntityId.toString()
          )
        );
      } else if (notification.type === NotificationType.WORK_ORDER_CREATED) {
        navigate(
          ROUTES.WORK_ORDER_DETAIL.replace(
            ":id",
            notification.relatedEntityId.toString()
          )
        );
      }
    }
  };

  /* ---------- statistics (top‑strip) ------------------------------- */
  const complaintEvents =
    (summary?.byType?.[NotificationType.COMPLAINT_SUBMITTED] ?? 0) +
    (summary?.byType?.[NotificationType.COMPLAINT_ASSIGNED] ?? 0) +
    (summary?.byType?.[NotificationType.COMPLAINT_VERIFIED] ?? 0) +
    (summary?.byType?.[NotificationType.COMPLAINT_CLOSED] ?? 0);

  const workOrderEvents =
    (summary?.byType?.[NotificationType.WORK_ORDER_CREATED] ?? 0) +
    (summary?.byType?.[NotificationType.PROGRESS_UPDATED] ?? 0);

  const escalationEvents = summary?.byType?.[NotificationType.ESCALATION_GENERATED] ?? 0;

  const unreadCount = unreadCountQuery.data?.data?.count ?? summary?.unreadCount ?? 0;

  /* ──────────────────────────────────────────────────────────────────── */
  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      {/* Header */}
      <PageHeader
        title="Notifications"
        subtitle="Stay updated with your latest alerts and activities."
      />

      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          icon="mark_email_unread"
          label="Unread"
          value={unreadCount ?? "–"}
          tone="primary"
        />
        <StatCard
          icon="assignment"
          label="Complaint Updates"
          value={complaintEvents}
          tone="blue"
        />
        <StatCard
          icon="construction"
          label="Work Order Updates"
          value={workOrderEvents}
          tone="orange"
        />
        <StatCard
          icon="warning"
          label="Escalations"
          value={escalationEvents}
          tone="red"
        />
      </div>

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        {/* Read / Unread toggle */}
        <div className="flex gap-2">
          <button
            className={
              filters.unreadOnly === false
                ? "text-label-md font-bold text-primary"
                : "text-label-md text-on-surface-variant"
            }
            onClick={() =>
              setFilters((f) => ({
                ...f,
                page: 1,
                unreadOnly: false,
              }))
            }
          >
            All
          </button>
          <span className="text-outline-variant">·</span>
          <button
            className={
              filters.unreadOnly === true
                ? "text-label-md font-bold text-primary"
                : "text-label-md text-on-surface-variant"
            }
            onClick={() =>
              setFilters((f) => ({
                ...f,
                page: 1,
                unreadOnly: true,
              }))
            }
          >
            Unread
          </button>
        </div>

        {/* Event‑type selector */}
        <div className="sm:w-64">
          <Select
            value={filters.eventType ?? ""}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                page: 1,
                eventType: (e.target.value || undefined) as
                  | NotificationType
                  | undefined,
              }))
            }
          >
            <option value="">All Event Types</option>
            {Object.values(NotificationType).map((type) => (
              <option key={type} value={type}>
                {EVENT_LABELS[type]}
              </option>
            ))}
          </Select>
        </div>

        {/* Mark‑all‑as‑read button */}
        <div className="flex gap-4 items-center">
          <label className="flex items-center gap-2 cursor-pointer text-body-md text-on-surface">
            <input
              type="checkbox"
              checked={filters.unreadOnly}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  unreadOnly: e.target.checked,
                  page: 1,
                }))
              }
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
      </div>

      {/* Notification list / empty / loading states */}
      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-surface-variant rounded-lg" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-surface rounded-lg border border-outline-variant p-12 text-center flex flex-col items-center justify-center">
          <span className="material-symbols-outlined text-5xl text-outline mb-4 opacity-50">
            notifications_off
          </span>
          <h2 className="text-title-md font-semibold text-on-surface">
            No notifications found
          </h2>
          <p className="text-body-md text-on-surface-variant mt-2">
            You&apos;re all caught up!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notification) => (
            <div
              key={notification.notificationId}
              onClick={() => handleNotificationClick(notification)}
              className={`flex items-start gap-4 p-4 rounded-lg border transition-colors cursor-pointer ${
                notification.isRead
                  ? "bg-surface border-outline-variant hover:border-outline"
                  : "bg-primary-container/10 border-primary/30 hover:border-primary"
              }`}
            >
              {/* Icon */}
              <div
                className={`p-2 rounded-full flex items-center justify-center ${
                  notification.isRead
                    ? "bg-surface-container-highest text-on-surface-variant"
                    : "bg-primary text-on-primary"
                }`}
              >
                <span className="material-symbols-outlined text-[24px]">
                  {getNotificationIcon(notification.type)}
                </span>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start gap-2">
                  <h3
                    className={`text-title-sm truncate ${
                      notification.isRead
                        ? "text-on-surface font-medium"
                        : "text-on-surface font-bold"
                    }`}
                  >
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

              {/* Mark‑as‑read button */}
              {!notification.isRead && (
                <button
                  onClick={(e) => handleMarkAsRead(e, notification.notificationId)}
                  className="p-1 rounded-full text-primary hover:bg-primary-container transition-colors"
                  title="Mark as read"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    check
                  </span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination (only when meta is present) */}
      {meta && meta.totalPages > 1 && (
        <div className="flex justify-between items-center bg-surface p-4 rounded-lg border border-outline-variant">
          <span className="text-body-sm text-on-surface-variant">
            Page {meta.page} of {meta.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() =>
                setFilters((f) => ({
                  ...f,
                  page: (f.page || 1) - 1,
                }))
              }
              disabled={meta.page <= 1}
              className="px-3 py-1 border border-outline text-label-md rounded disabled:opacity-50"
            >
              Prev
            </button>
            <button
              onClick={() =>
                setFilters((f) => ({
                  ...f,
                  page: (f.page || 1) + 1,
                }))
              }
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