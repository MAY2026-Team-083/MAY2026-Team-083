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
  policyId: number;
  categoryId: number;
  thresholdDays: number;
  recurrenceCount: number;
  recurrenceWindowDays: number;
  createdBy?: number | null;
  createdAt?: string;
}

export interface SLAPolicyUI extends SLAPolicy {
  id?: number;
  category?: string;
  department?: string;
}

export interface CreateSLAPolicyRequest {
  categoryId: number;
  thresholdDays: number;
  recurrenceCount?: number;
  recurrenceWindowDays?: number;
  category?: string;
  department?: string;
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
