import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { AddOfficerPanel } from "../components/AddOfficerPanel";
import { OfficerRosterTable } from "../components/OfficerRosterTable";
import { mockDepartments } from "../data";

export function DepartmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const department = mockDepartments.find((entry) => entry.id === id);

  if (!department) {
    return (
      <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-8 text-center">
        <h1 className="text-headline-md text-on-surface">
          Department not found
        </h1>
        <p className="mt-2 text-body-md text-on-surface-variant">
          The selected department could not be located.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[32px] border border-outline-variant bg-surface-container-low p-6 shadow-sm lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-label-md uppercase tracking-[0.24em] text-on-surface-variant">
            Department details
          </p>
          <h1 className="mt-2 text-display text-on-surface">
            {department.name}
          </h1>
          <p className="mt-2 text-body-md text-on-surface-variant">
            {department.jurisdiction} · Headed by {department.head}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-primary-container px-3 py-1 text-label-md text-on-primary-container">
            {department.status}
          </span>
          <Link
            to={ROUTES.DEPARTMENTS}
            className="rounded-full border border-outline px-4 py-2 text-sm font-semibold text-on-surface"
          >
            Back to departments
          </Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-4">
          <p className="text-label-sm text-on-surface-variant">Service score</p>
          <p className="mt-2 text-display text-on-surface">
            {department.serviceScore}%
          </p>
        </div>
        <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-4">
          <p className="text-label-sm text-on-surface-variant">
            Complaints this month
          </p>
          <p className="mt-2 text-display text-on-surface">
            {department.complaintVolume}
          </p>
        </div>
        <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-4">
          <p className="text-label-sm text-on-surface-variant">
            Avg. resolution
          </p>
          <p className="mt-2 text-display text-on-surface">
            {department.avgResolutionHours}h
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-5">
            <h2 className="text-title-md text-on-surface">
              Department officers
            </h2>
            <p className="mt-2 text-body-sm text-on-surface-variant">
              Current roster and workload distribution for this department.
            </p>
            <div className="mt-4">
              <OfficerRosterTable officers={department.officers} />
            </div>
          </div>

          <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-5">
            <h2 className="text-title-md text-on-surface">SLA policies</h2>
            <div className="mt-4 grid gap-3">
              {department.slaPolicies.map((policy) => (
                <div
                  key={policy.id}
                  className="rounded-2xl border border-outline-variant bg-surface px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-title-sm text-on-surface">
                      {policy.category}
                    </h3>
                    <span className="rounded-full bg-secondary-container px-3 py-1 text-label-md text-on-secondary-container">
                      {policy.targetHours}h
                    </span>
                  </div>
                  <p className="mt-2 text-body-sm text-on-surface-variant">
                    {policy.description}
                  </p>
                  <p className="mt-2 text-label-md text-on-surface-variant">
                    Escalates to {policy.escalationLevel}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <AddOfficerPanel departmentName={department.name} />

          <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-5">
            <h2 className="text-title-md text-on-surface">
              Escalation monitor
            </h2>
            <div className="mt-4 grid gap-3">
              {department.escalations.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-outline-variant bg-surface px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-title-sm text-on-surface">
                      {item.title}
                    </h3>
                    <span className="rounded-full bg-error-container px-3 py-1 text-label-md text-on-error-container">
                      {item.severity}
                    </span>
                  </div>
                  <p className="mt-2 text-body-sm text-on-surface-variant">
                    {item.status}
                  </p>
                  <p className="mt-2 text-label-md text-on-surface-variant">
                    Age {item.ageHours}h · due in {item.dueInHours}h
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
