import { type RegistrationTabType } from "../types";

interface AccountTypeSelectorProps {
  value: RegistrationTabType;
  onChange: (type: RegistrationTabType) => void;
}

export function AccountTypeSelector({ value, onChange }: AccountTypeSelectorProps) {
  return (
    <div className="mb-6 p-1.5 rounded-2xl bg-surface-container-low dark:bg-slate-800/80 border border-outline-variant/60 grid grid-cols-2 gap-1.5 shadow-inner">
      <button
        type="button"
        onClick={() => onChange("citizen")}
        className={`py-2.5 px-3 rounded-xl font-extrabold text-body-sm transition-all duration-200 flex items-center justify-center gap-2 select-none ${
          value === "citizen"
            ? "bg-blue-600 text-white shadow-md shadow-blue-500/20 scale-[1.02]"
            : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container/60"
        }`}
        aria-pressed={value === "citizen"}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          person
        </span>
        Citizen Registration
      </button>

      <button
        type="button"
        onClick={() => onChange("execution-provider")}
        className={`py-2.5 px-3 rounded-xl font-extrabold text-body-sm transition-all duration-200 flex items-center justify-center gap-2 select-none ${
          value === "execution-provider"
            ? "bg-blue-600 text-white shadow-md shadow-blue-500/20 scale-[1.02]"
            : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container/60"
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
