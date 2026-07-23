import { useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { StatCard } from "@/components/page/StatCard";
import { Select } from "@/components/ui/Select";
import { NotificationType } from "@/types/enums";
import { NotificationPanel } from "../components/NotificationPanel";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationList,
  useNotificationSummary,
} from "../hooks/useNotifications";
import type { NotificationFilters } from "../types";

const PAGE_SIZE = 10;

const EVENT_LABELS: Record<NotificationType, string> = {
  [NotificationType.COMPLAINT_SUBMITTED]:  "Complaint Submitted",
  [NotificationType.COMPLAINT_ASSIGNED]:   "Complaint Assigned",
  [NotificationType.WORK_ORDER_CREATED]:   "Work Order Created",
  [NotificationType.PROGRESS_UPDATED]:     "Progress Updated",
  [NotificationType.COMPLAINT_VERIFIED]:   "Complaint Verified",
  [NotificationType.COMPLAINT_CLOSED]:     "Complaint Closed",
  [NotificationType.ESCALATION_GENERATED]: "Escalation Generated",
};

export function NotificationsPage() {
  const [filters, setFilters] = useState<NotificationFilters>({ page: 1, pageSize: PAGE_SIZE });

  const summary      = useNotificationSummary();
  const list         = useNotificationList(filters);
  const markRead     = useMarkNotificationRead();
  const markAllRead  = useMarkAllNotificationsRead();

  const complaintEvents  = (summary.data?.byType[NotificationType.COMPLAINT_SUBMITTED] ?? 0)
    + (summary.data?.byType[NotificationType.COMPLAINT_ASSIGNED] ?? 0)
    + (summary.data?.byType[NotificationType.COMPLAINT_VERIFIED] ?? 0)
    + (summary.data?.byType[NotificationType.COMPLAINT_CLOSED] ?? 0);
  const workOrderEvents  = (summary.data?.byType[NotificationType.WORK_ORDER_CREATED] ?? 0)
    + (summary.data?.byType[NotificationType.PROGRESS_UPDATED] ?? 0);
  const escalationEvents = summary.data?.byType[NotificationType.ESCALATION_GENERATED] ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Notifications" subtitle="Recent activity across your complaints, work orders, and escalations." />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard icon="mark_email_unread" label="Unread"          value={summary.data?.unreadCount ?? "–"} tone="primary" />
        <StatCard icon="assignment"        label="Complaint Updates" value={complaintEvents}  tone="blue" />
        <StatCard icon="construction"      label="Work Order Updates" value={workOrderEvents} tone="orange" />
        <StatCard icon="warning"           label="Escalations"      value={escalationEvents}  tone="red" />
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="flex gap-2">
          <button
            className={filters.isRead === undefined ? "text-label-md font-bold text-primary" : "text-label-md text-on-surface-variant"}
            onClick={() => setFilters((f) => ({ ...f, page: 1, isRead: undefined }))}
          >
            All
          </button>
          <span className="text-outline-variant">·</span>
          <button
            className={filters.isRead === false ? "text-label-md font-bold text-primary" : "text-label-md text-on-surface-variant"}
            onClick={() => setFilters((f) => ({ ...f, page: 1, isRead: false }))}
          >
            Unread
          </button>
        </div>

        <div className="sm:w-64">
          <Select
            value={filters.eventType ?? ""}
            onChange={(e) => setFilters((f) => ({ ...f, page: 1, eventType: (e.target.value || undefined) as NotificationType | undefined }))}
          >
            <option value="">All Event Types</option>
            {Object.values(NotificationType).map((type) => (
              <option key={type} value={type}>{EVENT_LABELS[type]}</option>
            ))}
          </Select>
        </div>
      </div>

      <NotificationPanel
        notifications={list.data?.data}
        isLoading={list.isLoading}
        hasUnread={(summary.data?.unreadCount ?? 0) > 0}
        onMarkRead={(notificationId) => markRead.mutate(notificationId)}
        onMarkAllRead={() => markAllRead.mutate()}
      />
    </div>
  );
}
