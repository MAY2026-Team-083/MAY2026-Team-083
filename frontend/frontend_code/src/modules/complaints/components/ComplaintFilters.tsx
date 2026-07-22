import type { ChangeEvent } from "react";
import { ComplaintStatus } from "../types";
import type { ComplaintFilter } from "../types";

export interface ComplaintFiltersProps {
  /** The current active filters controlled by the parent component. */
  value: ComplaintFilter;
  /** Callback fired when any filter value changes. */
  onChange: (filters: ComplaintFilter) => void;
  /** Callback fired when the reset button is clicked. */
  onReset?: () => void;
}

/**
 * Reusable filter panel for the Complaint List page.
 * Completely controlled by the parent component (no internal state).
 * Does not fetch data or contain local business logic.
 */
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
      page: 1, // Reset to the first page whenever a filter changes
    });
  };

  return (
    <section 
      aria-labelledby="complaint-filters-heading" 
      className="bg-surface p-4 rounded-lg border border-outline-variant space-y-4"
    >
      <div className="flex justify-between items-center">
        <h2 id="complaint-filters-heading" className="text-title-md font-semibold text-on-surface">
          Filters
        </h2>
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="text-primary hover:text-on-primary-container text-label-md font-medium transition-colors"
            aria-label="Reset all filters"
          >
            Reset All
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {/* Status Filter */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-status" className="text-label-md text-on-surface-variant">
            Status
          </label>
          <select
            id="filter-status"
            name="status"
            value={value.status ?? ""}
            onChange={handleChange}
            className="border border-outline-variant rounded-md px-3 py-2 text-body-sm bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">All Statuses</option>
            {Object.values(ComplaintStatus).map((status) => (
              <option key={status} value={status}>
                {/* Convert 'IN_PROGRESS' to 'In Progress' for better readability */}
                {status.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}
              </option>
            ))}
          </select>
        </div>

        {/* Category ID Filter */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-categoryId" className="text-label-md text-on-surface-variant">
            Category ID
          </label>
          <input
            type="number"
            id="filter-categoryId"
            name="categoryId"
            min="1"
            value={value.categoryId ?? ""}
            onChange={handleChange}
            placeholder="e.g. 1"
            className="border border-outline-variant rounded-md px-3 py-2 text-body-sm bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Department ID Filter */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-departmentId" className="text-label-md text-on-surface-variant">
            Department ID
          </label>
          <input
            type="number"
            id="filter-departmentId"
            name="departmentId"
            min="1"
            value={value.departmentId ?? ""}
            onChange={handleChange}
            placeholder="e.g. 1"
            className="border border-outline-variant rounded-md px-3 py-2 text-body-sm bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Citizen ID Filter */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-citizenId" className="text-label-md text-on-surface-variant">
            Citizen ID
          </label>
          <input
            type="number"
            id="filter-citizenId"
            name="citizenId"
            min="1"
            value={value.citizenId ?? ""}
            onChange={handleChange}
            placeholder="e.g. 1"
            className="border border-outline-variant rounded-md px-3 py-2 text-body-sm bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Ward Filter */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-ward" className="text-label-md text-on-surface-variant">
            Ward
          </label>
          <input
            type="text"
            id="filter-ward"
            name="ward"
            value={value.ward ?? ""}
            onChange={handleChange}
            placeholder="Enter ward name"
            className="border border-outline-variant rounded-md px-3 py-2 text-body-sm bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Date From Filter */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-dateFrom" className="text-label-md text-on-surface-variant">
            Date From
          </label>
          <input
            type="date"
            id="filter-dateFrom"
            name="dateFrom"
            value={value.dateFrom ? value.dateFrom.split('T')[0] : ""}
            onChange={handleChange}
            className="border border-outline-variant rounded-md px-3 py-2 text-body-sm bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Date To Filter */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-dateTo" className="text-label-md text-on-surface-variant">
            Date To
          </label>
          <input
            type="date"
            id="filter-dateTo"
            name="dateTo"
            value={value.dateTo ? value.dateTo.split('T')[0] : ""}
            onChange={handleChange}
            className="border border-outline-variant rounded-md px-3 py-2 text-body-sm bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>
    </section>
  );
}
