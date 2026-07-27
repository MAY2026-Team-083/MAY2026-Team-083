import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface NotificationUpdate {
  id: number;
  icon: string;
  iconBg: string;
  iconColor: string;
  title: string;
  text: string;
  time: string;
}

const DEFAULT_UPDATES: NotificationUpdate[] = [
  {
    id: 1,
    icon: "chat_bubble",
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
    title: "New comment on #CS-4421",
    text: '"Crew dispatched to MG Road site. Traffic wardens informed."',
    time: "15 mins ago",
  },
  {
    id: 2,
    icon: "check_circle",
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    title: "Complaint Resolved",
    text: "Streetlight at Ward 12 is now operational. Please rate the service.",
    time: "3 hours ago",
  },
  {
    id: 3,
    icon: "info",
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    title: "Status Change",
    text: "Garbage Pileup report has been assigned to Sanitary Dept.",
    time: "Yesterday",
  },
];

export function RecentUpdatesPanel() {
  const handleClearAll = () => {
    // TODO: Wire clear all notifications API call when notification clearing endpoint is available.
  };

  return (
    <Card className="p-6 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm space-y-5">
      {/* Panel Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-title-md font-bold text-on-surface">Recent Updates</h3>
          <span className="w-2 h-2 rounded-full bg-red-500" aria-label="Unread notifications indicator" />
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-4 divide-y divide-outline-variant/30">
        {DEFAULT_UPDATES.map((update, index) => (
          <div key={update.id} className={`flex items-start gap-3.5 ${index > 0 ? "pt-4" : ""}`}>
            <div className={`w-9 h-9 rounded-xl ${update.iconBg} ${update.iconColor} flex items-center justify-center shrink-0 mt-0.5`}>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {update.icon}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-body-sm font-bold text-on-surface leading-snug">
                {update.title}
              </p>
              <p className="text-body-sm text-on-surface-variant mt-0.5 italic leading-relaxed">
                {update.text}
              </p>
              <p className="text-[11px] text-on-surface-variant/60 mt-1">
                {update.time}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Clear Action Button */}
      <div className="pt-2">
        <Button
          variant="outline"
          size="md"
          onClick={handleClearAll}
          className="w-full h-10 border-outline-variant/60 text-body-sm font-semibold text-on-surface hover:bg-surface-container-low rounded-lg transition-colors"
        >
          Clear All Notifications
        </Button>
      </div>
    </Card>
  );
}
