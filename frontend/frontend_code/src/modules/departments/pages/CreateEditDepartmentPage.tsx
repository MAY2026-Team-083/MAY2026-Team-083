import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";

export function CreateEditDepartmentPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-[32px] border border-outline-variant bg-surface-container-low p-6 shadow-sm">
        <p className="text-label-md uppercase tracking-[0.24em] text-on-surface-variant">
          Department setup
        </p>
        <h1 className="mt-2 text-display text-on-surface">
          Create or edit department
        </h1>
        <p className="mt-2 max-w-2xl text-body-md text-on-surface-variant">
          Configure department ownership, jurisdiction, and default SLA routing
          for the administration workflow.
        </p>
      </div>

      <form className="grid gap-6 rounded-[32px] border border-outline-variant bg-surface-container-low p-6 shadow-sm lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <div>
            <label className="text-label-md text-on-surface">
              Department name
            </label>
            <input
              className="mt-2 w-full rounded-2xl border border-outline-variant bg-surface px-4 py-3 text-on-surface"
              placeholder="e.g. Health & Sanitation"
            />
          </div>
          <div>
            <label className="text-label-md text-on-surface">
              Department code
            </label>
            <input
              className="mt-2 w-full rounded-2xl border border-outline-variant bg-surface px-4 py-3 text-on-surface"
              placeholder="e.g. HSN-04"
            />
          </div>
          <div>
            <label className="text-label-md text-on-surface">
              Head officer
            </label>
            <input
              className="mt-2 w-full rounded-2xl border border-outline-variant bg-surface px-4 py-3 text-on-surface"
              placeholder="Name"
            />
          </div>
          <div>
            <label className="text-label-md text-on-surface">
              Jurisdiction
            </label>
            <input
              className="mt-2 w-full rounded-2xl border border-outline-variant bg-surface px-4 py-3 text-on-surface"
              placeholder="Service area"
            />
          </div>
        </div>

        <div className="space-y-4 rounded-3xl border border-outline-variant bg-surface p-5">
          <div>
            <label className="text-label-md text-on-surface">
              Default SLA target
            </label>
            <input
              className="mt-2 w-full rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-3 text-on-surface"
              placeholder="12"
            />
          </div>
          <div>
            <label className="text-label-md text-on-surface">
              Escalation policy
            </label>
            <textarea
              className="mt-2 min-h-[140px] w-full rounded-2xl border border-outline-variant bg-surface-container-low px-4 py-3 text-on-surface"
              placeholder="Describe the auto-escalation path for this department"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
            >
              Save department
            </button>
            <Link
              to={ROUTES.DEPARTMENTS}
              className="rounded-full border border-outline px-4 py-2 text-sm font-semibold text-on-surface"
            >
              Cancel
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}
