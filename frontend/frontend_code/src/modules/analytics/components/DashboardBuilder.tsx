// ─────────────────────────────────────────────────────────────────────────────
// DashboardBuilder — Full BI Layout Orchestrator & Grid Renderer
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useState } from "react";
import { toast } from "sonner";
import { TABS } from "../constants/analytics.constants";
import type { AnalyticsFilters, WidgetId } from "../types/analytics.types";
import { useDashboardLayout } from "../hooks/useDashboardLayout";
import { getWidgetConfig } from "../widgets/widget.registry";
import { WidgetShell } from "../widgets/WidgetShell";
import { WidgetRenderer } from "../widgets/WidgetRenderer";
import { DashboardSidebar } from "./DashboardSidebar";

interface DashboardBuilderProps {
  filters: AnalyticsFilters;
  onDrillDown?: (type: string, payload: unknown) => void;
}

function DashboardBuilderInner({ filters, onDrillDown }: DashboardBuilderProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const {
    activeTab,
    setActiveTab,
    addWidgetToTab,
    removeWidgetFromTab,
    togglePinWidget,
    resizeWidget,
    resetLayout,
  } = useDashboardLayout();

  const visibleWidgets = activeTab.widgets.filter((w) => !w.hidden);
  const activeWidgetIds = visibleWidgets.map((w) => w.widgetId);

  // Sort widgets: pinned first, then by order
  const sortedWidgets = [...visibleWidgets].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return a.order - b.order;
  });

  function handleReset() {
    resetLayout();
    toast.success("Dashboard layout reset to enterprise default.");
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation & Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-outline-variant/40">
        {/* Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-1 max-w-full no-scrollbar">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 rounded-2xl text-xs font-black transition-all flex items-center gap-2 shrink-0 ${
                activeTab.tabId === t.id
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                  : "bg-surface border border-outline-variant/60 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
              }`}
            >
              <span className="material-symbols-outlined text-[17px]">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        {/* Builder Toolbar */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-outline-variant/60 text-xs font-extrabold text-on-surface hover:bg-surface-container-low transition-colors shadow-xs"
          >
            <span className="material-symbols-outlined text-[17px] text-blue-400">widgets</span>
            + Add Widget
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset layout to default"
            className="flex items-center gap-1 px-3 py-2 rounded-xl border border-outline-variant/60 text-xs font-bold text-on-surface-variant hover:text-red-400 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">restart_alt</span>
            Reset
          </button>
        </div>
      </div>

      {/* Widget Grid */}
      {sortedWidgets.length === 0 ? (
        <div className="bg-surface rounded-3xl border border-dashed border-outline-variant/60 p-12 text-center space-y-3">
          <span className="material-symbols-outlined text-4xl text-on-surface-variant">widgets</span>
          <p className="text-sm font-black text-on-surface">No widgets active in this view</p>
          <p className="text-xs text-on-surface-variant font-medium max-w-sm mx-auto">
            Click "+ Add Widget" above to customize your dashboard tab with analytical cards.
          </p>
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-black shadow-md inline-block"
          >
            Open Widget Gallery
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {sortedWidgets.map((w) => {
            const config = getWidgetConfig(w.widgetId as WidgetId);
            if (!config) return null;

            return (
              <WidgetShell
                key={w.widgetId}
                config={config}
                pinned={w.pinned}
                hidden={w.hidden}
                colSpan={w.colSpan}
                onTogglePin={() => togglePinWidget(activeTab.tabId, w.widgetId)}
                onHide={() => removeWidgetFromTab(activeTab.tabId, w.widgetId)}
                onResize={(newSpan) => resizeWidget(activeTab.tabId, w.widgetId, newSpan)}
              >
                <WidgetRenderer
                  widgetId={w.widgetId as WidgetId}
                  filters={filters}
                  onDrillDown={onDrillDown}
                />
              </WidgetShell>
            );
          })}
        </div>
      )}

      {/* Widget Picker Sidebar Drawer */}
      <DashboardSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeTabName={activeTab.tabName}
        activeWidgetIds={activeWidgetIds}
        onAddWidget={(id) => {
          addWidgetToTab(activeTab.tabId, id);
          toast.success(`Widget added to ${activeTab.tabName}`);
        }}
      />
    </div>
  );
}

export const DashboardBuilder = memo(DashboardBuilderInner);
