import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { DepartmentCard } from "../components/DepartmentCard";
import { mockDepartments } from "../data";

export function DepartmentListPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[32px] border border-outline-variant bg-gradient-to-br from-primary-container to-surface-container-low p-6 shadow-sm md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-label-md uppercase tracking-[0.24em] text-on-surface-variant">
            Administration centre
          </p>
          <h1 className="mt-2 text-display text-on-surface">
            Department management
          </h1>
          <p className="mt-3 max-w-2xl text-body-md text-on-surface-variant">
            Review departments, officer coverage, SLA health, and live
            escalation activity from a single control panel.
          </p>
        </div>
        <Link
          to={ROUTES.CREATE_DEPARTMENT}
          className="inline-flex items-center justify-center rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
        >
          Create department
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-4">
          <p className="text-label-sm text-on-surface-variant">
            Active departments
          </p>
          <p className="mt-2 text-display text-on-surface">
            {mockDepartments.length}
          </p>
        </div>
        <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-4">
          <p className="text-label-sm text-on-surface-variant">Live officers</p>
          <p className="mt-2 text-display text-on-surface">
            {mockDepartments.reduce(
              (count, dept) => count + dept.officers.length,
              0,
            )}
          </p>
        </div>
        <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-4">
          <p className="text-label-sm text-on-surface-variant">
            Open escalations
          </p>
          <p className="mt-2 text-display text-on-surface">
            {mockDepartments.reduce(
              (count, dept) => count + dept.escalations.length,
              0,
            )}
          </p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {mockDepartments.map((department) => (
          <DepartmentCard key={department.id} department={department} />
        ))}
      </div>
    </div>
  );
}
