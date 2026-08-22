import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useNotificationList } from "@/modules/notifications/hooks/useNotifications";
import { notificationsApi } from "@/modules/notifications/api";
import { timeAgo } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function RecentUpdatesPanel() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: notificationsRes, isLoading } = useNotificationList({ page: 1, pageSize: 5 });

  const notifications = notificationsRes?.data || [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAllMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("All notifications marked as read.");
    },
  });

  const getEventBadge = (eventType: string) => {
    switch (eventType) {
      case "STATUS_CHANGED":
        return {
          icon: "info",
          iconBg: "bg-amber-50 dark:bg-amber-950/60",
          iconColor: "text-amber-600 dark:text-amber-400",
          title: "Status Change",
        };
      case "RESOLVED":
      case "CLOSED":
        return {
          icon: "check_circle",
          iconBg: "bg-emerald-50 dark:bg-emerald-950/60",
          iconColor: "text-emerald-600 dark:text-emerald-400",
          title: "Complaint Resolved",
        };
      case "COMMENT_ADDED":
        return {
          icon: "chat_bubble",
          iconBg: "bg-blue-50 dark:bg-blue-950/60",
          iconColor: "text-blue-600 dark:text-blue-400",
          title: "New Comment",
        };
      case "WORK_ORDER_ASSIGNED":
        return {
          icon: "assignment_ind",
          iconBg: "bg-indigo-50 dark:bg-indigo-950/60",
          iconColor: "text-indigo-600 dark:text-indigo-400",
          title: "Assignment Update",
        };
      default:
        return {
          icon: "notifications",
          iconBg: "bg-blue-50 dark:bg-blue-950/60",
          iconColor: "text-blue-600 dark:text-blue-400",
          title: "Activity Update",
        };
    }
  };

  const handleNotificationClick = (complaintId?: number) => {
    if (complaintId) {
      navigate(`/complaints/${complaintId}`);
    } else {
      navigate("/notifications");
    }
  };

  return (
    <Card className="p-6 bg-surface dark:bg-slate-900/90 rounded-3xl border border-outline-variant/60 shadow-md space-y-5">
      {/* Panel Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-title-md font-black text-on-surface">Recent Updates</h3>
          {unreadCount > 0 && (
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" aria-label="Unread notifications indicator" />
          )}
        </div>
        {unreadCount > 0 && (
          <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-800">
            {unreadCount} New
          </span>
        )}
      </div>

      {/* Notifications List */}
      {isLoading ? (
        <div className="py-6 text-center text-xs text-on-surface-variant/70">
          <span className="material-symbols-outlined text-[24px] animate-spin block mb-1">
            sync
          </span>
          Loading recent updates…
        </div>
      ) : notifications.length === 0 ? (
        <div className="py-6 text-center text-xs text-on-surface-variant/70">
          <span className="material-symbols-outlined text-[32px] text-on-surface-variant/40 block mb-1">
            notifications_off
          </span>
          No recent updates. All caught up!
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.slice(0, 5).map((n) => {
            const badge = getEventBadge(n.eventType);
            return (
              <div
                key={n.notificationId}
                onClick={() => handleNotificationClick(n.complaintId)}
                className={`p-3 rounded-2xl transition-all cursor-pointer flex items-start gap-3.5 group hover:bg-surface-container-low dark:hover:bg-slate-800/60 border border-transparent hover:border-outline-variant/40 ${
                  !n.isRead ? "bg-blue-50/40 dark:bg-blue-950/20" : ""
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl ${badge.iconBg} ${badge.iconColor} flex items-center justify-center shrink-0 mt-0.5 border border-outline-variant/30 group-hover:scale-105 transition-transform`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {badge.icon}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-body-sm font-bold text-on-surface leading-snug group-hover:text-primary transition-colors truncate">
                      {badge.title} {n.complaintId ? `#CS-${n.complaintId}` : ""}
                    </p>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5 italic leading-relaxed line-clamp-2">
                    {n.message}
                  </p>
                  <p className="text-[11px] text-on-surface-variant/60 mt-1 font-medium">
                    {timeAgo(n.sentAt || (n as any).createdAt)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Clear/Read Action Button */}
      {notifications.length > 0 && unreadCount > 0 && (
        <div className="pt-2">
          <Button
            variant="outline"
            size="md"
            disabled={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
            className="w-full h-10 border-outline-variant/60 text-body-sm font-bold text-on-surface hover:bg-surface-container-low dark:hover:bg-slate-800 rounded-xl transition-all"
          >
            Mark All as Read
          </Button>
        </div>
      )}
    </Card>
  );
}
