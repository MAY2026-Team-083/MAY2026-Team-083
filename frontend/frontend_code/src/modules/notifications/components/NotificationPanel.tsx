import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/feedback/EmptyState";
import { LoadingSpinner } from "@/components/feedback/LoadingSpinner";
import { NotificationItem } from "./NotificationItem";
import type { NotificationItem as NotificationItemType } from "../types";

interface NotificationPanelProps {
  notifications:  NotificationItemType[] | undefined;
  isLoading:      boolean;
  onMarkRead:     (notificationId: number) => void;
  onMarkAllRead:  () => void;
  hasUnread:      boolean;
}

/** Activity timeline — chronological feed of the caller's notifications (complaint, work order, and escalation events). */
export function NotificationPanel({ notifications, isLoading, onMarkRead, onMarkAllRead, hasUnread }: NotificationPanelProps) {
  return (
    <Card className="overflow-hidden">
      <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between">
        <h3 className="text-title-md font-bold text-on-surface">Activity Timeline</h3>
        <Button variant="outline" disabled={!hasUnread} onClick={onMarkAllRead}>
          Mark all read
        </Button>
      </div>

      {isLoading && <div className="p-6"><LoadingSpinner /></div>}

      {notifications && notifications.length === 0 && (
        <EmptyState icon="notifications" title="No activity yet" description="Updates on complaints, work orders, and escalations will show up here." />
      )}

      {notifications && notifications.length > 0 && (
        <div className="divide-y divide-outline-variant">
          {notifications.map((notification) => (
            <NotificationItem key={notification.notificationId} notification={notification} onMarkRead={onMarkRead} />
          ))}
        </div>
      )}
    </Card>
  );
}
