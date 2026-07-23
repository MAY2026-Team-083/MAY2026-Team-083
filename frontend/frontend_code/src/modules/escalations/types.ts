/** GET /escalations/kpi-summary response — top-of-page KPI strip for the Escalation Monitor. */
export interface EscalationKpiSummary {
  totalComplaints:      number;
  pendingComplaints:    number;
  inProgressComplaints: number;
  regionalComplaints:   number; // complaints spanning multiple wards/zones within a region
  escalatedComplaints:  number;
  escalatedTrend?:      string;
}
