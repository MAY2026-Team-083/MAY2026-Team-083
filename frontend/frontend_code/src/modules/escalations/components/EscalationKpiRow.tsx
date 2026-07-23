import { StatCard } from "@/components/page/StatCard";
import type { EscalationKpiSummary } from "../types";

interface EscalationKpiRowProps {
  kpi: EscalationKpiSummary | undefined;
}

/** Top-of-page KPI strip for the Escalation Monitor — total/pending/in-progress/regional/escalated complaints. */
export function EscalationKpiRow({ kpi }: EscalationKpiRowProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <StatCard icon="assignment"      label="Total Complaints"   value={kpi?.totalComplaints ?? "–"}      tone="primary" />
      <StatCard icon="schedule"        label="Pending"            value={kpi?.pendingComplaints ?? "–"}    tone="orange" />
      <StatCard icon="sync"            label="In Progress"        value={kpi?.inProgressComplaints ?? "–"} tone="blue" />
      <StatCard icon="map"             label="Regional Complaints" value={kpi?.regionalComplaints ?? "–"} tone="green" />
      <StatCard icon="warning"         label="Escalated"          value={kpi?.escalatedComplaints ?? "–"}  trend={kpi?.escalatedTrend} tone="red" />
    </div>
  );
}
