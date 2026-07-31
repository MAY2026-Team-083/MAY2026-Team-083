// ─────────────────────────────────────────────────────────────────────────────
// DashboardSidebar — Widget picker drawer for adding widgets
// ─────────────────────────────────────────────────────────────────────────────
import { memo } from "react";
import { WIDGET_REGISTRY } from "../constants/analytics.constants";
import type { WidgetId } from "../types/analytics.types";

interface DashboardSidebarProps {
  open: boolean;
  onClose: () => void;
  activeTabName: string;
  activeWidgetIds: string[];
  onAddWidget: (widgetId: WidgetId) => void;
}

function DashboardSidebarInner({
  open, onClose, activeTabName, activeWidgetIds, onAddWidget,
}: DashboardSidebarProps) {
  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40 backdrop-blur-xs"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed top-0 right-0 bottom-0 w-80 md:w-96 bg-surface border-l border-outline-variant/60 z-50 p-6 shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-200">
        <div className="space-y-4 overflow-y-auto pr-1">
          {/* Drawer Header */}
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant/40">
            <div>
              <h3 className="text-lg font-black text-on-surface">Widget Gallery</h3>
              <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                Add widgets to tab: <strong className="text-blue-400">{activeTabName}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl flex items-center justify-center border border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
            >
              ×
            </button>
          </div>

          {/* Available Widgets List */}
          <div className="space-y-3 pt-2">
            {WIDGET_REGISTRY.map((w) => {
              const isAdded = activeWidgetIds.includes(w.id);
              return (
                <div
                  key={w.id}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    isAdded
                      ? "bg-surface-container-low border-outline-variant/40 opacity-60"
                      : "bg-surface border-outline-variant/60 hover:border-blue-500/60 hover:shadow-md"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-[18px]">{w.icon}</span>
                      </div>
                      <div>
                        <p className="text-xs font-black text-on-surface">{w.title}</p>
                        <p className="text-[10px] text-on-surface-variant font-medium mt-0.5 leading-normal">
                          {w.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isAdded}
                      onClick={() => onAddWidget(w.id)}
                      className={`px-3 py-1.5 rounded-xl text-[10px] font-black shrink-0 transition-all ${
                        isAdded
                          ? "bg-surface-container text-on-surface-variant cursor-not-allowed"
                          : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
                      }`}
                    >
                      {isAdded ? "Added" : "+ Add"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-outline-variant/30 text-center">
          <p className="text-[10px] text-on-surface-variant font-medium">
            Changes persist automatically to your local browser storage.
          </p>
        </div>
      </div>
    </>
  );
}

export const DashboardSidebar = memo(DashboardSidebarInner);
