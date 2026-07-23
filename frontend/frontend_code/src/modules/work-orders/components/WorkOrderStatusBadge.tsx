import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { WorkStatus } from "@/types/enums";

const TONE: Record<WorkStatus, BadgeTone> = {
  [WorkStatus.PENDING]:     "orange",
  [WorkStatus.SCHEDULED]:   "blue",
  [WorkStatus.IN_PROGRESS]: "blue",
  [WorkStatus.COMPLETED]:   "green",
  [WorkStatus.RETURNED]:    "red",
  [WorkStatus.CANCELLED]:   "neutral",
};

const LABELS: Record<WorkStatus, string> = {
  [WorkStatus.PENDING]:     "Pending",
  [WorkStatus.SCHEDULED]:   "Scheduled",
  [WorkStatus.IN_PROGRESS]: "In Progress",
  [WorkStatus.COMPLETED]:   "Completed",
  [WorkStatus.RETURNED]:    "Returned",
  [WorkStatus.CANCELLED]:   "Cancelled",
};

export function WorkOrderStatusBadge({ status }: { status: WorkStatus }) {
  return <Badge tone={TONE[status]}>{LABELS[status]}</Badge>;
}
