import React from "react";
import { Priority } from "@/types/enums";

export interface PriorityIndicatorProps {
  priority: Priority | string;
  className?: string;
  showDot?: boolean;
}

const PRIORITY_CONFIG: Record<string, { dot: string; text: string; label: string }> = {
  [Priority.LOW]: { dot: "bg-emerald-500", text: "text-emerald-700", label: "Low Priority" },
  [Priority.MEDIUM]: { dot: "bg-amber-500", text: "text-amber-700", label: "Medium Priority" },
  [Priority.HIGH]: { dot: "bg-orange-500", text: "text-orange-700", label: "High Priority" },
  [Priority.CRITICAL]: { dot: "bg-red-600", text: "text-red-700", label: "Critical Priority" },
};

export const PriorityIndicator: React.FC<PriorityIndicatorProps> = ({
  priority,
  className = "",
  showDot = true,
}) => {
  const config = PRIORITY_CONFIG[priority] || { dot: "bg-gray-400", text: "text-gray-700", label: priority };

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${config.text} ${className}`}>
      {showDot && <span className={`w-2 h-2 rounded-full ${config.dot}`} />}
      {config.label}
    </span>
  );
};
