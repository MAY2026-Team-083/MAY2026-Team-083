import { Card } from "@/components/ui/Card";
import { ComplaintStatus } from "@/types/enums";

interface ActiveComplaintCardProps {
  docketNumber?: string;
  title?: string;
  location?: string;
  status?: ComplaintStatus;
}

const TIMELINE_STAGES = [
  { id: "submitted", label: "Submitted", defaultTime: "Oct 12, 09:00 AM" },
  { id: "verified", label: "Verified", defaultTime: "Oct 12, 02:30 PM" },
  { id: "in_progress", label: "In Progress", defaultTime: "Oct 13, 10:15 AM" },
  { id: "resolved", label: "Resolved", defaultTime: "Expected Oct 15" },
];

export function ActiveComplaintCard({
  docketNumber = "#CS-2024-4421",
  title = "Pot-hole repair on MG Road",
  location = "Reported near Landmark Mall entrance.",
  status = ComplaintStatus.IN_PROGRESS,
}: ActiveComplaintCardProps) {
  // Determine timeline progress based on current complaint status
  const getStageState = (stageId: string) => {
    switch (status) {
      case ComplaintStatus.RESOLVED:
      case ComplaintStatus.VERIFIED:
      case ComplaintStatus.CLOSED:
        return "completed";
      case ComplaintStatus.IN_PROGRESS:
      case ComplaintStatus.ASSIGNED:
        if (stageId === "submitted" || stageId === "verified") return "completed";
        if (stageId === "in_progress") return "active";
        return "pending";
      case ComplaintStatus.ACKNOWLEDGED:
      case ComplaintStatus.CONFIRMED:
        if (stageId === "submitted") return "completed";
        if (stageId === "verified") return "active";
        return "pending";
      case ComplaintStatus.SUBMITTED:
      default:
        if (stageId === "submitted") return "active";
        return "pending";
    }
  };

  return (
    <Card className="p-6 bg-surface rounded-2xl border border-outline-variant/50 shadow-sm space-y-6">
      {/* Card Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-title-md font-bold text-on-surface">Active Complaint Status</h3>
        <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-label-sm font-bold tracking-wide">
          {docketNumber}
        </span>
      </div>

      {/* Complaint Info Block */}
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            build
          </span>
        </div>
        <div>
          <h4 className="text-title-sm font-bold text-on-surface leading-snug">{title}</h4>
          <p className="text-body-sm text-on-surface-variant mt-0.5">{location}</p>
        </div>
      </div>

      {/* Timeline Tracker */}
      <div className="pt-2">
        <div className="relative flex items-center justify-between">
          {/* Connecting Line Background */}
          <div
            className="absolute top-4 left-6 right-6 h-0.5 bg-outline-variant/40 -z-0"
            aria-hidden="true"
          />

          {/* Timeline Nodes */}
          {TIMELINE_STAGES.map((stage, _index) => {
            const state = getStageState(stage.id);
            const isCompleted = state === "completed";
            const isActive = state === "active";

            return (
              <div key={stage.id} className="relative z-10 flex flex-col items-center text-center">
                {/* Node Icon */}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-body-sm font-semibold transition-all ${
                    isCompleted
                      ? "bg-blue-600 text-white shadow-sm"
                      : isActive
                      ? "bg-blue-600 text-white ring-4 ring-blue-100 shadow-md"
                      : "bg-surface border-2 border-outline-variant/60 text-on-surface-variant/40"
                  }`}
                >
                  {isCompleted ? (
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      check
                    </span>
                  ) : isActive ? (
                    <div className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                  ) : (
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      schedule
                    </span>
                  )}
                </div>

                {/* Stage Labels */}
                <p
                  className={`text-label-sm mt-2 font-bold ${
                    isCompleted || isActive ? "text-on-surface" : "text-on-surface-variant/50"
                  }`}
                >
                  {stage.label}
                </p>
                <p className="text-[10px] text-on-surface-variant/60 mt-0.5 font-medium">
                  {stage.defaultTime}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
