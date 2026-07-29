import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

export type StatCardTone = "primary" | "green" | "blue" | "orange" | "red";

const ICON_TONE_CLASSES: Record<StatCardTone, string> = {
  primary: "bg-primary/10 text-primary",
  green: "bg-green-100 text-green-700",
  blue: "bg-blue-100 text-blue-700",
  orange: "bg-orange-100 text-orange-700",
  red: "bg-red-100 text-red-700",
};

const TREND_TONE_CLASSES: Record<StatCardTone, string> = {
  primary: "text-primary",
  green: "text-green-700",
  blue: "text-blue-700",
  orange: "text-orange-700",
  red: "text-red-700",
};

interface StatCardProps {
  icon: string; // Material Symbol name
  label: string;
  value: string | number;
  trend?: string;
  tone?: StatCardTone;
  to?: string;
  onClick?: () => void;
  className?: string;
}

/** KPI bento tile — icon + trend badge on top, big value + label below. Optionally clickable. */
export function StatCard({
  icon,
  label,
  value,
  trend,
  tone = "primary",
  to,
  onClick,
  className = "",
}: StatCardProps) {
  const content = (
    <Card
      className={cn(
        "p-6 flex flex-col gap-2 transition-all duration-200",
        (to || onClick) && "hover:shadow-md hover:border-primary/40 cursor-pointer active:scale-[0.99]",
        className
      )}
      onClick={onClick}
    >
      <div className="flex justify-between items-start">
        <span className={cn("material-symbols-outlined icon-lg p-2 rounded-DEFAULT", ICON_TONE_CLASSES[tone])}>
          {icon}
        </span>
        {trend && <span className={cn("text-xs font-bold", TREND_TONE_CLASSES[tone])}>{trend}</span>}
      </div>
      <p className="text-label-md text-on-surface-variant uppercase tracking-wider">{label}</p>
      <p className="text-display text-on-surface">{value}</p>
    </Card>
  );

  if (to) {
    return <Link to={to} className="block">{content}</Link>;
  }

  return content;
}
