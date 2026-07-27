import type { ChangeEvent } from "react";
import { ComplaintStatus } from "@/types/enums";
import type { ComplaintFilterParams } from "../types";
import { MUNICIPAL_WARDS } from "@/mocks/data/wards.data";

export interface ComplaintFiltersProps {
  /** The current active filters controlled by the parent component. */
  value: ComplaintFilterParams;
  /** Callback fired when any filter value changes. */
  onChange: (filters: ComplaintFilterParams) => void;
  /** Callback fired when the reset button is clicked. */
  onReset?: () => void;
}

const CATEGORY_OPTIONS = [
  { id: 1, label: "Roads & Footpaths" },
  { id: 2, label: "Waste Management" },
  { id: 3, label: "Water & Sewerage" },
  { id: 4, label: "Electricity & Lights" },
];

export function ComplaintFilters({ value, onChange, onReset }: ComplaintFiltersProps) {
  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value: rawValue, type } = e.target;
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let finalValue: any = rawValue;

    if (type === "number") {
      finalValue = rawValue === "" ? undefined : Number(rawValue);
    } else if (rawValue === "") {
      finalValue = undefined;
    }

    onChange({
      ...value,
      [name]: finalValue,
      page: 1, // Reset to page 1 on filter change
    });
  };

  return (
    <section 
      aria-labelledby="complaint-filters-heading" 
      className="bg-surface p-5 rounded-2xl border border-outline-variant/50 shadow-sm space-y-4"
    >
      <div className="flex justify-between items-center pb-2 border-b border-outline-variant/30">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
            tune
          </span>
          <h2 id="complaint-filters-heading" className="text-title-md font-bold text-on-surface">
            Filter Complaints
          </h2>
        </div>
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="text-primary hover:underline text-label-md font-semibold transition-colors flex items-center gap-1"
            aria-label="Reset all filters"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              restart_alt
            </span>
            Reset All
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {/* Search Input */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-search" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
            Search
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px] pointer-events-none" aria-hidden="true">
              search
            </span>
            <input
              type="text"
              id="filter-search"
              name="search"
              value={value.search ?? ""}
              onChange={handleChange}
              placeholder="Docket ID or keyword..."
              className="w-full pl-9 pr-3 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {/* Status Filter */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-status" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
            Status
          </label>
          <select
            id="filter-status"
            name="status"
            value={value.status ?? ""}
            onChange={handleChange}
            className="w-full px-3 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Statuses</option>
            {Object.values(ComplaintStatus).map((status: string) => (
              <option key={status} value={status}>
                {status.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c: string) => c.toUpperCase())}
              </option>
            ))}
          </select>
        </div>

        {/* Category Filter */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-categoryId" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
            Category
          </label>
          <select
            id="filter-categoryId"
            name="categoryId"
            value={value.categoryId ?? ""}
            onChange={handleChange}
            className="w-full px-3 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Categories</option>
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        {/* Ward Filter */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="filter-ward" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
            Ward
          </label>
          <select
            id="filter-ward"
            name="ward"
            value={value.ward ?? ""}
            onChange={handleChange}
            className="w-full px-3 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Wards</option>
            {MUNICIPAL_WARDS.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
