import { colors } from "@/theme/colors";
import { Priority } from "@/types/enums";

const LABELS: Record<Priority, string> = {
  [Priority.LOW]:      "Low",
  [Priority.MEDIUM]:   "Medium",
  [Priority.HIGH]:     "High",
  [Priority.CRITICAL]: "Critical",
};

/** Colored dot + label — used for complaint and work-order priority across all role dashboards. */
export function PriorityIndicator({ priority }: { priority: Priority }) {
  const tone = colors.priority[priority];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase" style={{ color: tone.text }}>
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tone.dot }} />
      {LABELS[priority]}
    </span>
  );
}
