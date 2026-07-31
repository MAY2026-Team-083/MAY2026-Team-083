// ─────────────────────────────────────────────────────────────────────────────
// Analytics Filter State Hook — with localStorage persistence
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import {
  type AnalyticsFilters,
  DEFAULT_FILTERS,
} from "../types/analytics.types";

const STORAGE_KEY = "civicsaathi_analytics_filters_v2";

function loadPersistedFilters(): AnalyticsFilters {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FILTERS;
    return { ...DEFAULT_FILTERS, ...(JSON.parse(raw) as Partial<AnalyticsFilters>) };
  } catch {
    return DEFAULT_FILTERS;
  }
}

export function useAnalyticsFilters() {
  const [filters, setFiltersRaw] = useState<AnalyticsFilters>(loadPersistedFilters);

  // Persist on every change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
    } catch {
      // storage full — ignore
    }
  }, [filters]);

  const setFilters = useCallback((patch: Partial<AnalyticsFilters>) => {
    setFiltersRaw((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFiltersRaw(DEFAULT_FILTERS);
  }, []);

  /** Returns true if any filter differs from defaults */
  const hasActiveFilters =
    filters.department !== "ALL" ||
    filters.ward !== "ALL" ||
    filters.zone !== "ALL" ||
    filters.category !== "ALL" ||
    filters.priority !== "ALL" ||
    filters.status !== "ALL" ||
    filters.source !== "ALL" ||
    filters.slaStatus !== "ALL" ||
    filters.vendor !== "ALL" ||
    filters.dateRange !== "last_30d";

  return { filters, setFilters, resetFilters, hasActiveFilters };
}
