/** GET /escalations/kpi-summary response — top-of-page KPI strip for the Escalation Monitor. */
export interface EscalationKpiSummary {
  totalComplaints:      number;
  pendingComplaints:    number;
  inProgressComplaints: number;
  regionalComplaints:   number; // complaints spanning multiple wards/zones within a region
  escalatedComplaints:  number;
  escalatedTrend?:      string;
}

export interface SLAPolicy {
  id: number;
  category: string;
  thresholdDays: number;
  recurrenceCount: number;
  recurrenceWindowDays: number;
  createdBy: string;
  department: string;
}

export interface CreateSLAPolicyRequest {
  category: string;
  thresholdDays: number;
  recurrenceCount: number;
  recurrenceWindowDays: number;
  department: string;
}

export interface OverdueComplaintItem {
  complaintId: number;
  docketNumber: string;
  daysOpen: number;
  thresholdDays: number;
}

export interface ChronicComplaintItem {
  rootDocketNumber: string;
  occurrenceCount: number;
  windowDays: number;
}
