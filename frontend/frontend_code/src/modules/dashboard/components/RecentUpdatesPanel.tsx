import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface NotificationUpdate {
  id: number;
  complaintId?: number;
  icon: string;
  iconBg: string;
  iconColor: string;
  title: string;
  text: string;
  time: string;
  unread?: boolean;
}

const INITIAL_UPDATES: NotificationUpdate[] = [
  {
    id: 1,
    complaintId: 1,
    icon: "chat_bubble",
    iconBg: "bg-blue-50 dark:bg-blue-950/60",
    iconColor: "text-blue-600 dark:text-blue-400",
    title: "New comment on #CS-4421",
    text: '"Crew dispatched to MG Road site. Traffic wardens informed."',
    time: "15 mins ago",
    unread: true,
  },
  {
    id: 2,
    complaintId: 2,
    icon: "check_circle",
    iconBg: "bg-emerald-50 dark:bg-emerald-950/60",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    title: "Complaint Resolved",
    text: "Streetlight at Ward 12 is now operational. Please rate the service.",
    time: "3 hours ago",
    unread: true,
  },
  {
    id: 3,
    complaintId: 3,
    icon: "info",
    iconBg: "bg-amber-50 dark:bg-amber-950/60",
    iconColor: "text-amber-600 dark:text-amber-400",
    title: "Status Change",
    text: "Garbage Pileup report has been assigned to Sanitary Dept.",
    time: "Yesterday",
    unread: false,
  },
];

export function RecentUpdatesPanel() {
  const navigate = useNavigate();
  const [updates, setUpdates] = useState<NotificationUpdate[]>(INITIAL_UPDATES);

  const unreadCount = updates.filter((u) => u.unread).length;

  const handleUpdateClick = (update: NotificationUpdate) => {
    // Mark item as read
    setUpdates((prev) =>
      prev.map((item) => (item.id === update.id ? { ...item, unread: false } : item))
    );
    navigate(`/complaints/${update.complaintId ?? 1}`);
  };

  const handleClearAll = () => {
    setUpdates([]);
    toast.success("All notifications cleared.");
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
      {updates.length === 0 ? (
        <div className="py-6 text-center text-xs text-on-surface-variant/70">
          <span className="material-symbols-outlined text-[32px] text-on-surface-variant/40 block mb-1">
            notifications_off
          </span>
          No new updates. All caught up!
        </div>
      ) : (
        <div className="space-y-2">
          {updates.map((update) => (
            <div
              key={update.id}
              onClick={() => handleUpdateClick(update)}
              className={`p-3 rounded-2xl transition-all cursor-pointer flex items-start gap-3.5 group hover:bg-surface-container-low dark:hover:bg-slate-800/60 border border-transparent hover:border-outline-variant/40 ${
                update.unread ? "bg-blue-50/40 dark:bg-blue-950/20" : ""
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl ${update.iconBg} ${update.iconColor} flex items-center justify-center shrink-0 mt-0.5 border border-outline-variant/30 group-hover:scale-105 transition-transform`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {update.icon}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-body-sm font-bold text-on-surface leading-snug group-hover:text-primary transition-colors truncate">
                    {update.title}
                  </p>
                  {update.unread && (
                    <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-on-surface-variant mt-0.5 italic leading-relaxed line-clamp-2">
                  {update.text}
                </p>
                <p className="text-[11px] text-on-surface-variant/60 mt-1 font-medium">
                  {update.time}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Clear Action Button */}
      {updates.length > 0 && (
        <div className="pt-2">
          <Button
            variant="outline"
            size="md"
            onClick={handleClearAll}
            className="w-full h-10 border-outline-variant/60 text-body-sm font-bold text-on-surface hover:bg-surface-container-low dark:hover:bg-slate-800 rounded-xl transition-all"
          >
            Clear All Notifications
          </Button>
        </div>
      )}
    </Card>
  );
}
