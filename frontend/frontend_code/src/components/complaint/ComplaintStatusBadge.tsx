import { colors, type StatusKey } from "@/theme/colors";
import { ComplaintStatus } from "@/types/enums";

const LABELS: Record<ComplaintStatus, string> = {
  [ComplaintStatus.SUBMITTED]:    "Submitted",
  [ComplaintStatus.ACKNOWLEDGED]: "Acknowledged",
  [ComplaintStatus.CONFIRMED]:    "Confirmed",
  [ComplaintStatus.ASSIGNED]:     "Assigned",
  [ComplaintStatus.IN_PROGRESS]:  "In Progress",
  [ComplaintStatus.RESOLVED]:     "Resolved",
  [ComplaintStatus.VERIFIED]:     "Verified",
  [ComplaintStatus.CLOSED]:       "Closed",
  [ComplaintStatus.REJECTED]:     "Rejected",
  [ComplaintStatus.REOPENED]:     "Reopened",
};

/** Status pill colored from the shared theme.colors.status map — keeps every module's status colors in sync. */
export function ComplaintStatusBadge({ status }: { status: ComplaintStatus }) {
  const key = status.toLowerCase() as StatusKey;
  const tone = colors.status[key];

  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border"
      style={{ backgroundColor: tone.bg, color: tone.text, borderColor: tone.border }}
    >
      {LABELS[status]}
    </span>
  );
}
