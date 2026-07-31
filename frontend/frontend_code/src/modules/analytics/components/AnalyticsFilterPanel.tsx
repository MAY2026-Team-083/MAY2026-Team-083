// ─────────────────────────────────────────────────────────────────────────────
// Analytics Filter Panel — Unified filter bar for all BI widgets
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useState } from "react";
import type { AnalyticsFilters, DateRangePreset } from "../types/analytics.types";

interface AnalyticsFilterPanelProps {
  filters: AnalyticsFilters;
  onChange: (patch: Partial<AnalyticsFilters>) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

const DATE_PRESETS: { value: DateRangePreset; label: string }[] = [
  { value: "today",        label: "Today"       },
  { value: "yesterday",    label: "Yesterday"   },
  { value: "last_7d",      label: "Last 7D"     },
  { value: "last_30d",     label: "Last 30D"    },
  { value: "this_month",   label: "This Month"  },
  { value: "last_month",   label: "Last Month"  },
  { value: "this_quarter", label: "Quarter"     },
  { value: "this_year",    label: "This Year"   },
];

const DEPARTMENTS = [
  { value: "ALL",     label: "All Departments" },
  { value: "ROADS",   label: "BBMP Roads"      },
  { value: "WATER",   label: "BWSSB Water"     },
  { value: "BESCOM",  label: "BESCOM"          },
  { value: "WASTE",   label: "BBMP Waste"      },
  { value: "STORM",   label: "Storm Water"     },
  { value: "LIGHT",   label: "Street Lighting" },
];

const WARDS = [
  { value: "ALL",     label: "All Wards (52)"     },
  { value: "42",      label: "Ward 42 – CBD"       },
  { value: "174",     label: "Ward 174 – Indiranagar" },
  { value: "68",      label: "Ward 68 – Koramangala" },
  { value: "28",      label: "Ward 28 – Whitefield" },
  { value: "14",      label: "Ward 14 – Bellandur"  },
  { value: "91",      label: "Ward 91 – HSR Layout" },
];

const CATEGORIES = [
  { value: "ALL",      label: "All Categories"     },
  { value: "ROADS",    label: "Roads & Potholes"   },
  { value: "WASTE",    label: "Solid Waste"        },
  { value: "WATER",    label: "Water Supply"       },
  { value: "LIGHTING", label: "Street Lighting"    },
  { value: "STORM",    label: "Storm Water"        },
];

const PRIORITIES = [
  { value: "ALL",      label: "All Priorities" },
  { value: "CRITICAL", label: "Critical"       },
  { value: "HIGH",     label: "High"           },
  { value: "MEDIUM",   label: "Medium"         },
  { value: "LOW",      label: "Low"            },
];

const SLA_STATUSES = [
  { value: "ALL",           label: "All SLA Status"   },
  { value: "ON_TARGET",     label: "On Target"        },
  { value: "WARNING",       label: "At Risk"          },
  { value: "EXCEEDS_LIMIT", label: "SLA Breach"       },
];

const SOURCES = [
  { value: "ALL",      label: "All Sources"  },
  { value: "MOBILE",   label: "Mobile App"   },
  { value: "PORTAL",   label: "Web Portal"   },
  { value: "CALL",     label: "Call Center"  },
  { value: "FIELD",    label: "Field Officer"},
];

function selectCls() {
  return "px-3 h-9 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/60 transition-colors";
}

function AnalyticsFilterPanelInner({ filters, onChange, onReset, hasActiveFilters }: AnalyticsFilterPanelProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-4">
      {/* Row 1: Date presets + expand toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Date range pill group */}
        <div className="p-1 rounded-2xl bg-surface-container-low flex flex-wrap items-center gap-1 border border-outline-variant/60">
          {DATE_PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              aria-pressed={filters.dateRange === p.value}
              onClick={() => onChange({ dateRange: p.value })}
              className={`px-3.5 py-1.5 rounded-xl text-[10px] font-black transition-all ${
                filters.dateRange === p.value
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {/* Active filter indicator */}
          {hasActiveFilters && (
            <span className="px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-[10px] font-black text-blue-400">
              Filtered
            </span>
          )}
          {/* Expand toggle */}
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-outline-variant/60 text-xs font-bold text-on-surface hover:bg-surface-container-low transition-colors"
            aria-expanded={expanded}
          >
            <span className="material-symbols-outlined text-[16px]">tune</span>
            {expanded ? "Hide Filters" : "More Filters"}
          </button>
          {/* Reset */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="flex items-center gap-1 text-xs font-bold text-on-surface-variant hover:text-red-400 transition-colors"
              aria-label="Reset all filters"
            >
              <span className="material-symbols-outlined text-[16px]">restart_alt</span>
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Core dropdowns (always visible) */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="sr-only" htmlFor="filter-dept">Department</label>
        <select
          id="filter-dept"
          value={filters.department}
          onChange={(e) => onChange({ department: e.target.value })}
          className={selectCls()}
        >
          {DEPARTMENTS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>

        <label className="sr-only" htmlFor="filter-ward">Ward</label>
        <select
          id="filter-ward"
          value={filters.ward}
          onChange={(e) => onChange({ ward: e.target.value })}
          className={selectCls()}
        >
          {WARDS.map((w) => <option key={w.value} value={w.value}>{w.label}</option>)}
        </select>

        <label className="sr-only" htmlFor="filter-cat">Category</label>
        <select
          id="filter-cat"
          value={filters.category}
          onChange={(e) => onChange({ category: e.target.value })}
          className={selectCls()}
        >
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </div>

      {/* Row 3: Extended filters (collapsible) */}
      {expanded && (
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-outline-variant/30 animate-in slide-in-from-top-2 duration-200">
          <label className="sr-only" htmlFor="filter-priority">Priority</label>
          <select
            id="filter-priority"
            value={filters.priority}
            onChange={(e) => onChange({ priority: e.target.value })}
            className={selectCls()}
          >
            {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>

          <label className="sr-only" htmlFor="filter-sla">SLA Status</label>
          <select
            id="filter-sla"
            value={filters.slaStatus}
            onChange={(e) => onChange({ slaStatus: e.target.value })}
            className={selectCls()}
          >
            {SLA_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>

          <label className="sr-only" htmlFor="filter-source">Source</label>
          <select
            id="filter-source"
            value={filters.source}
            onChange={(e) => onChange({ source: e.target.value })}
            className={selectCls()}
          >
            {SOURCES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>

          {/* Active filter chips */}
          <div className="flex flex-wrap gap-2 ml-2">
            {filters.department !== "ALL" && (
              <span className="px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-[10px] font-black text-blue-400 flex items-center gap-1">
                {DEPARTMENTS.find((d) => d.value === filters.department)?.label}
                <button type="button" onClick={() => onChange({ department: "ALL" })} className="ml-0.5 hover:text-blue-200">×</button>
              </span>
            )}
            {filters.ward !== "ALL" && (
              <span className="px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-[10px] font-black text-purple-400 flex items-center gap-1">
                {WARDS.find((w) => w.value === filters.ward)?.label}
                <button type="button" onClick={() => onChange({ ward: "ALL" })} className="ml-0.5 hover:text-purple-200">×</button>
              </span>
            )}
            {filters.priority !== "ALL" && (
              <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-[10px] font-black text-amber-400 flex items-center gap-1">
                {filters.priority}
                <button type="button" onClick={() => onChange({ priority: "ALL" })} className="ml-0.5 hover:text-amber-200">×</button>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export const AnalyticsFilterPanel = memo(AnalyticsFilterPanelInner);
