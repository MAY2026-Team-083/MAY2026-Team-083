import { PageHeader } from "@/components/page/PageHeader";
import { EscalationKpiRow } from "../components/EscalationKpiRow";
import { useEscalationKpiSummary } from "../hooks/useEscalations";

export function EscalationMonitorPage() {
  const kpi = useEscalationKpiSummary();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Escalation Monitor"
        subtitle="City-wide complaint load at a glance — overdue queue and hotspot detail land here next."
      />

      <EscalationKpiRow kpi={kpi.data} />
    </div>
  );
}
