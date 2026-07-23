interface AddOfficerPanelProps {
  departmentName: string;
}

export function AddOfficerPanel({ departmentName }: AddOfficerPanelProps) {
  return (
    <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-label-md uppercase tracking-[0.2em] text-on-surface-variant">
            Officer onboarding
          </p>
          <h3 className="mt-2 text-title-md text-on-surface">
            Add a department officer
          </h3>
          <p className="mt-2 text-body-sm text-on-surface-variant">
            Assign a new officer to {departmentName} and set their first routing
            focus.
          </p>
        </div>
        <button
          type="button"
          className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary"
        >
          Add officer
        </button>
      </div>
    </div>
  );
}
