import { type AccountType } from "../types";

interface AccountTypeSelectorProps {
  value: AccountType;
  onChange: (type: AccountType) => void;
}

export function AccountTypeSelector({ value, onChange }: AccountTypeSelectorProps) {
  return (
    <div className="mb-6 p-1.5 rounded-xl bg-surface-container-low border border-outline-variant/60 flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange("citizen")}
        className={`flex-1 py-2.5 px-3 rounded-lg font-semibold text-body-sm transition-all flex items-center justify-center gap-2 ${
          value === "citizen"
            ? "bg-surface text-primary shadow-sm border border-outline-variant/40"
            : "text-on-surface-variant hover:text-on-surface"
        }`}
        aria-pressed={value === "citizen"}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          person
        </span>
        Citizen
      </button>

      <button
        type="button"
        onClick={() => onChange("execution-provider")}
        className={`flex-1 py-2.5 px-3 rounded-lg font-semibold text-body-sm transition-all flex items-center justify-center gap-2 ${
          value === "execution-provider"
            ? "bg-surface text-primary shadow-sm border border-outline-variant/40"
            : "text-on-surface-variant hover:text-on-surface"
        }`}
        aria-pressed={value === "execution-provider"}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          engineering
        </span>
        Execution Provider
      </button>
    </div>
  );
}
