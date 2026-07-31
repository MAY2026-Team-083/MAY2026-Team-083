// ─────────────────────────────────────────────────────────────────────────────
// Reusable Chart Widget Skeleton (loading state)
// ─────────────────────────────────────────────────────────────────────────────
export function ChartSkeleton() {
  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm animate-pulse">
      <div className="flex items-center justify-between mb-6">
        <div className="space-y-2">
          <div className="h-5 w-44 bg-surface-container-low rounded-xl" />
          <div className="h-3 w-32 bg-surface-container-low rounded-xl" />
        </div>
        <div className="h-8 w-24 bg-surface-container-low rounded-xl" />
      </div>
      <div className="h-56 w-full bg-surface-container-low rounded-2xl" />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Chart Error State
// ─────────────────────────────────────────────────────────────────────────────
interface ChartErrorProps {
  message?: string;
  onRetry?: () => void;
}

export function ChartError({ message = "Failed to load chart data.", onRetry }: ChartErrorProps) {
  return (
    <div className="bg-surface rounded-3xl border border-red-500/20 p-6 shadow-sm flex flex-col items-center justify-center gap-4 min-h-[260px]">
      <span className="material-symbols-outlined text-red-400 text-5xl">error_outline</span>
      <div className="text-center space-y-1">
        <p className="text-sm font-extrabold text-on-surface">Chart Unavailable</p>
        <p className="text-xs text-on-surface-variant font-medium">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-4 py-2 rounded-xl border border-outline-variant/60 text-xs font-bold text-on-surface hover:bg-surface-container-low transition-colors flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[16px]">refresh</span>
          Retry
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Chart Empty State
// ─────────────────────────────────────────────────────────────────────────────
interface ChartEmptyProps {
  label?: string;
}

export function ChartEmpty({ label = "No data for the selected filters." }: ChartEmptyProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 min-h-[200px] text-center">
      <span className="material-symbols-outlined text-on-surface-variant/40 text-5xl">bar_chart</span>
      <p className="text-xs text-on-surface-variant font-medium">{label}</p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Chart Type Toggle Button Group
// ─────────────────────────────────────────────────────────────────────────────
interface ChartTypeToggleProps<T extends string> {
  options: { value: T; icon: string; label: string }[];
  value: T;
  onChange: (v: T) => void;
}

export function ChartTypeToggle<T extends string>({ options, value, onChange }: ChartTypeToggleProps<T>) {
  return (
    <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/40">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          title={opt.label}
          aria-label={opt.label}
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
            value === opt.value
              ? "bg-blue-600 text-white shadow-sm"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[16px]">{opt.icon}</span>
        </button>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Custom Recharts Tooltip Wrapper
// ─────────────────────────────────────────────────────────────────────────────
export interface AnalyticsTooltipPayloadItem {
  name?: string | number;
  value?: number | string | Array<number | string>;
  color?: string;
  payload?: Record<string, unknown>;
}

export interface AnalyticsTooltipProps {
  active?: boolean;
  payload?: AnalyticsTooltipPayloadItem[];
  label?: string;
  formatter?: (value: number, name: string) => [string, string];
  extraRows?: (payload: AnalyticsTooltipPayloadItem[]) => React.ReactNode;
}

export function AnalyticsTooltip({ active, payload, label, formatter, extraRows }: AnalyticsTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-surface/95 backdrop-blur-md border border-outline-variant/60 rounded-2xl shadow-xl p-3.5 text-xs font-medium min-w-[150px]">
      {label && (
        <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-wider mb-2 pb-1.5 border-b border-outline-variant/30">
          {label}
        </p>
      )}
      <div className="space-y-1.5">
        {payload.map((entry, idx) => {
          const entryName = String(entry.name ?? "");
          const numVal = Array.isArray(entry.value)
            ? Number(entry.value[0] ?? 0)
            : typeof entry.value === "number"
            ? entry.value
            : Number(entry.value ?? 0);
          const [formattedVal, formattedName] = formatter
            ? formatter(numVal, entryName)
            : [numVal.toLocaleString("en-IN"), entryName];
          return (
            <div key={`${entryName}-${idx}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-on-surface-variant">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: entry.color ?? "#3b82f6" }} />
                {formattedName}
              </span>
              <span className="font-extrabold text-on-surface font-mono">{formattedVal}</span>
            </div>
          );
        })}
        {extraRows && payload.length > 0 && extraRows(payload)}
      </div>
    </div>
  );
}
