// ─────────────────────────────────────────────────────────────────────────────
// Compare Mode Panel — Side-by-side comparative analysis of entities
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useState } from "react";
import type { CompareAnalyticsResponse, CompareEntity } from "../types/analytics.types";
import { ChartEmpty, ChartError, ChartSkeleton } from "./ChartPrimitives";
import { fmtCurrency } from "../utils/chart.utils";

interface CompareModePanelProps {
  data?: CompareAnalyticsResponse;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

function CompareModePanelInner({ data, isLoading, isError, onRetry }: CompareModePanelProps) {
  const [entityType, setEntityType] = useState<CompareEntity>("department");
  const [selectedIds, setSelectedIds] = useState<string[]>(["ROADS", "WATER", "BESCOM"]);

  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!data || !data.items || data.items.length === 0) return <ChartEmpty />;

  const filteredItems = data.items.filter(
    (item) => selectedIds.length === 0 || selectedIds.includes(item.entityId)
  );

  function toggleEntity(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  }

  function renderMetricValue(val: number, format: string, unit: string) {
    if (format === "currency") return fmtCurrency(val);
    if (format === "percent") return `${val}%`;
    return `${val}${unit}`;
  }

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-on-surface">Comparative BI Analysis</h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Side-by-side cross-entity performance matrix — {data.period ?? "Jul 2026"}
          </p>
        </div>

        {/* Entity type tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/40">
          {[
            { value: "department", label: "Departments" },
            { value: "ward",       label: "Wards"       },
            { value: "vendor",     label: "Vendors"     },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                setEntityType(opt.value as CompareEntity);
                setSelectedIds(data.items.slice(0, 3).map((i) => i.entityId));
              }}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${
                entityType === opt.value ? "bg-blue-600 text-white" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Entity Selector Chips */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-variant/30">
        <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-wider mr-1">
          Select Entities to Compare:
        </span>
        {data.items.map((item) => {
          const isSelected = selectedIds.includes(item.entityId);
          return (
            <button
              key={item.entityId}
              type="button"
              onClick={() => toggleEntity(item.entityId)}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all border ${
                isSelected
                  ? "bg-blue-500/10 border-blue-500/40 text-blue-400"
                  : "bg-surface-container-low border-outline-variant/40 text-on-surface-variant opacity-60 hover:opacity-100"
              }`}
            >
              {isSelected ? "✓ " : "+ "}{item.entityName}
            </button>
          );
        })}
      </div>

      {/* Comparison Table Grid */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-outline-variant/40 text-on-surface-variant text-[10px] uppercase font-black tracking-wider">
              <th className="py-3 px-4 bg-surface-container-low/50 rounded-tl-xl">Metric</th>
              {filteredItems.map((item) => (
                <th key={item.entityId} className="py-3 px-4 text-center bg-surface-container-low/50 font-black text-on-surface">
                  {item.entityName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/20 font-medium">
            {data.availableMetrics.map((m) => (
              <tr key={m.key} className="hover:bg-surface-container-low/30 transition-colors">
                <td className="py-3 px-4 font-bold text-on-surface flex items-center justify-between">
                  <span>{m.label}</span>
                  <span className="text-[10px] font-normal text-on-surface-variant">{m.unit}</span>
                </td>
                {filteredItems.map((item) => {
                  const val = item.metrics[m.key] ?? 0;
                  return (
                    <td key={item.entityId} className="py-3 px-4 text-center font-extrabold text-on-surface font-mono">
                      {renderMetricValue(val, m.format, m.unit)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const CompareModePanel = memo(CompareModePanelInner);
