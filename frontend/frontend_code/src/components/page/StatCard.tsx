import { Card } from "@/components/ui/Card";
import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: ReactNode;
  trend?: { value: number; label: string; isPositive: boolean };
  className?: string;
}

export function StatCard({ title, value, icon, trend, className }: StatCardProps) {
  return (
    <Card className={cn("p-6 flex flex-col gap-2", className)}>
      <div className="flex justify-between items-center text-on-surface-variant">
        <span className="text-body-md font-medium">{title}</span>
        {icon && <span className="text-primary">{icon}</span>}
      </div>
      <div className="text-display font-bold text-on-surface">{value}</div>
      {trend && (
        <div className="flex items-center gap-2 mt-2">
          <span className={cn("text-body-sm font-semibold", trend.isPositive ? "text-green-600" : "text-error")}>
            {trend.isPositive ? "+" : ""}{trend.value}%
          </span>
          <span className="text-body-sm text-on-surface-variant">{trend.label}</span>
        </div>
      )}
    </Card>
  );
}
