import { mockDepartments } from "@/modules/departments/data";

export function SLAPolicyPage() {
  const policies = mockDepartments.flatMap((department) =>
    department.slaPolicies.map((policy) => ({
      ...policy,
      department: department.name,
    })),
  );

  return (
    <div className="space-y-6">
      <div className="rounded-[32px] border border-outline-variant bg-surface-container-low p-6 shadow-sm">
        <p className="text-label-md uppercase tracking-[0.24em] text-on-surface-variant">
          SLA policies
        </p>
        <h1 className="mt-2 text-display text-on-surface">
          Service level policy management
        </h1>
        <p className="mt-2 text-body-md text-on-surface-variant">
          Review response targets, escalation triggers, and department routing
          logic for critical civic services.
        </p>
      </div>

      <div className="grid gap-3">
        {policies.map((policy) => (
          <div
            key={policy.id}
            className="rounded-3xl border border-outline-variant bg-surface-container-low p-5"
          >
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <h2 className="text-title-md text-on-surface">
                  {policy.category}
                </h2>
                <p className="mt-1 text-body-sm text-on-surface-variant">
                  {policy.department}
                </p>
              </div>
              <span className="rounded-full bg-secondary-container px-3 py-1 text-label-md text-on-secondary-container">
                {policy.targetHours}h target
              </span>
            </div>
            <p className="mt-3 text-body-sm text-on-surface-variant">
              {policy.description}
            </p>
            <p className="mt-3 text-label-md text-on-surface-variant">
              Escalation path: {policy.escalationLevel}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
