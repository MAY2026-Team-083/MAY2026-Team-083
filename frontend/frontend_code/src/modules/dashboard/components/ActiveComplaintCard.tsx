import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { ComplaintStatus } from "@/types/enums";

interface ActiveComplaintCardProps {
  complaintId?: number;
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
  complaintId = 1,
  docketNumber = "#CS-2026-4421",
  title = "Garbage Pileup on MG Road, Central Market",
  location = "Reported near MG Road, Central Market",
  status = ComplaintStatus.IN_PROGRESS,
}: ActiveComplaintCardProps) {
  const navigate = useNavigate();

  const handleNavigate = () => {
    navigate(`/complaints/${complaintId}`);
  };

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
    <Card
      onClick={handleNavigate}
      className="p-6 bg-surface dark:bg-slate-900/90 rounded-3xl border border-outline-variant/60 shadow-md space-y-6 cursor-pointer hover:shadow-xl hover:border-primary/50 transition-all duration-300 group select-none"
    >
      {/* Card Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-title-md font-black text-on-surface group-hover:text-primary transition-colors">
            Active Complaint Status
          </h3>
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant/40 group-hover:text-primary group-hover:translate-x-1 transition-all">
            arrow_forward
          </span>
        </div>

        <span className="px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-label-sm font-extrabold tracking-wide border border-blue-200/60 dark:border-blue-800/60 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-2xs">
          {docketNumber}
        </span>
      </div>

      {/* Complaint Info Block */}
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-200/50 group-hover:scale-105 transition-transform">
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            build
          </span>
        </div>
        <div>
          <h4 className="text-title-sm font-bold text-on-surface leading-snug group-hover:text-primary transition-colors">
            {title}
          </h4>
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
          {TIMELINE_STAGES.map((stage) => {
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
                      ? "bg-blue-600 text-white ring-4 ring-blue-100 dark:ring-blue-900 shadow-md"
                      : "bg-surface dark:bg-slate-800 border-2 border-outline-variant/60 text-on-surface-variant/40"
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
