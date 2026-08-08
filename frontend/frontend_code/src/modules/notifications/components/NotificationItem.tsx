import { cn, timeAgo } from "@/lib/utils";
import { NotificationEvent } from "@/types/enums";
import type { NotificationItem as NotificationItemType } from "../types";

const EVENT_META: Record<NotificationEvent, { icon: string; classes: string }> = {
  [NotificationEvent.COMPLAINT_SUBMITTED]:  { icon: "assignment",   classes: "bg-primary/10 text-primary" },
  [NotificationEvent.COMPLAINT_ASSIGNED]:   { icon: "person_add",   classes: "bg-blue-100 text-blue-700" },
  [NotificationEvent.WORK_ORDER_CREATED]:   { icon: "construction", classes: "bg-blue-100 text-blue-700" },
  [NotificationEvent.PROGRESS_UPDATED]:     { icon: "sync",         classes: "bg-orange-100 text-orange-700" },
  [NotificationEvent.COMPLAINT_VERIFIED]:   { icon: "verified",     classes: "bg-green-100 text-green-700" },
  [NotificationEvent.COMPLAINT_CLOSED]:     { icon: "check_circle", classes: "bg-green-100 text-green-700" },
  [NotificationEvent.ESCALATION_GENERATED]: { icon: "warning",      classes: "bg-red-100 text-red-700" },
};

interface NotificationItemProps {
  notification: NotificationItemType;
  onMarkRead:   (notificationId: number) => void;
}

/** One row of the activity timeline — icon by event type, message, relative time, unread dot + mark-as-read action. */
export function NotificationItem({ notification, onMarkRead }: NotificationItemProps) {
  const meta = EVENT_META[notification.eventType];

  const handleClick = () => {
    if (!notification.isRead) {
      onMarkRead(notification.notificationId);
    }
  };

  return (
    <div
      onClick={handleClick}
      className={cn(
        "flex items-start gap-3 px-4 py-3 transition-colors cursor-pointer hover:bg-surface-container-high/50",
        !notification.isRead && "bg-primary/5"
      )}
    >
      <span className={cn("material-symbols-outlined p-2 rounded-full shrink-0", meta.classes)}>{meta.icon}</span>

      <div className="flex-1 min-w-0">
        <p className={cn("text-body-sm", notification.isRead ? "text-on-surface-variant" : "text-on-surface font-semibold")}>
          {notification.message}
        </p>
        <p className="text-[11px] text-on-surface-variant mt-0.5">{timeAgo(notification.sentAt)}</p>
      </div>

      {!notification.isRead && (
        <button
          className="text-label-md text-primary hover:underline shrink-0"
          onClick={(e) => {
            e.stopPropagation();
            onMarkRead(notification.notificationId);
          }}
        >
          Mark read
        </button>
      )}
    </div>
  );
}
