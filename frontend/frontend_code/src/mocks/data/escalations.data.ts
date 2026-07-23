import type { EscalationKpiSummary } from "@/modules/escalations/types";

export const mockEscalationKpiSummary: EscalationKpiSummary = {
  totalComplaints:      842,
  pendingComplaints:    96,
  inProgressComplaints: 214,
  regionalComplaints:   58,
  escalatedComplaints:  34,
  escalatedTrend:       "+6 this week",
};
