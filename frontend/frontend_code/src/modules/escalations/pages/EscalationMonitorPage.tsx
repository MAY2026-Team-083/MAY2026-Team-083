import { mockDepartments } from "@/modules/departments/data";

export function EscalationMonitorPage() {
  const escalations = mockDepartments.flatMap((department) =>
    department.escalations.map((item) => ({
      ...item,
      department: department.name,
    })),
  );

  return (
    <div className="space-y-6">
      <div className="rounded-[32px] border border-outline-variant bg-surface-container-low p-6 shadow-sm">
        <p className="text-label-md uppercase tracking-[0.24em] text-on-surface-variant">
          Escalation management
        </p>
        <h1 className="mt-2 text-display text-on-surface">
          Escalation monitor
        </h1>
        <p className="mt-2 text-body-md text-on-surface-variant">
          Track overdue issues, severity, and the current department response
          state.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-4">
          <p className="text-label-sm text-on-surface-variant">High severity</p>
          <p className="mt-2 text-display text-on-surface">
            {escalations.filter((item) => item.severity === "High").length}
          </p>
        </div>
        <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-4">
          <p className="text-label-sm text-on-surface-variant">
            Awaiting action
          </p>
          <p className="mt-2 text-display text-on-surface">
            {
              escalations.filter(
                (item) =>
                  item.status.includes("Await") ||
                  item.status.includes("review"),
              ).length
            }
          </p>
        </div>
        <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-4">
          <p className="text-label-sm text-on-surface-variant">Open docket</p>
          <p className="mt-2 text-display text-on-surface">
            {escalations.length}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {escalations.map((item) => (
          <div
            key={item.id}
            className="rounded-3xl border border-outline-variant bg-surface-container-low p-5"
          >
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <h2 className="text-title-md text-on-surface">{item.title}</h2>
                <p className="mt-1 text-body-sm text-on-surface-variant">
                  {item.department}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-error-container px-3 py-1 text-label-md text-on-error-container">
                  {item.severity}
                </span>
                <span className="rounded-full bg-primary-container px-3 py-1 text-label-md text-on-primary-container">
                  {item.status}
                </span>
              </div>
            </div>
            <p className="mt-3 text-body-sm text-on-surface-variant">
              Age {item.ageHours}h · due in {item.dueInHours}h
            </p>
          </div>
        ))}
      </div>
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
