import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import type { Department } from "../types";

interface DepartmentCardProps {
  department: Department;
}

export function DepartmentCard({ department }: DepartmentCardProps) {
  return (
    <Link
      to={`${ROUTES.DEPARTMENTS}/${department.id}`}
      className="block rounded-3xl border border-outline-variant bg-surface-container-low p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-primary"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-label-md uppercase tracking-[0.2em] text-on-surface-variant">
            {department.code}
          </p>
          <h3 className="mt-2 text-title-md text-on-surface">
            {department.name}
          </h3>
          <p className="mt-2 text-body-sm text-on-surface-variant">
            {department.jurisdiction}
          </p>
        </div>
        <span className="rounded-full bg-primary-container px-3 py-1 text-label-md text-on-primary-container">
          {department.status}
        </span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-surface px-3 py-3">
          <p className="text-label-sm text-on-surface-variant">Service score</p>
          <p className="mt-1 text-title-lg text-on-surface">
            {department.serviceScore}%
          </p>
        </div>
        <div className="rounded-2xl bg-surface px-3 py-3">
          <p className="text-label-sm text-on-surface-variant">Complaints</p>
          <p className="mt-1 text-title-lg text-on-surface">
            {department.complaintVolume}
          </p>
        </div>
        <div className="rounded-2xl bg-surface px-3 py-3">
          <p className="text-label-sm text-on-surface-variant">Avg. resolve</p>
          <p className="mt-1 text-title-lg text-on-surface">
            {department.avgResolutionHours}h
          </p>
        </div>
      </div>
    </Link>
  );
}
