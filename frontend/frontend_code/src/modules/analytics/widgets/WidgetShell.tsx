// ─────────────────────────────────────────────────────────────────────────────
// WidgetShell — Universal wrapper for BI widgets with layout controls
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useState } from "react";
import { toast } from "sonner";
import type { WidgetConfig } from "../types/analytics.types";

interface WidgetShellProps {
  config: WidgetConfig;
  pinned?: boolean;
  hidden?: boolean;
  colSpan?: 1 | 2 | 3 | 4;
  onTogglePin?: () => void;
  onHide?: () => void;
  onResize?: (newSpan: 1 | 2 | 3 | 4) => void;
  onRefresh?: () => void;
  children: React.ReactNode;
}

function WidgetShellInner({
  config,
  pinned = false,
  hidden = false,
  colSpan = 2,
  onTogglePin,
  onHide,
  onResize,
  onRefresh,
  children,
}: WidgetShellProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  if (hidden) return null;

  const colSpanClasses: Record<number, string> = {
    1: "col-span-1",
    2: "col-span-1 lg:col-span-2",
    3: "col-span-1 lg:col-span-3",
    4: "col-span-1 lg:col-span-4",
  };

  function handleExportWidget() {
    toast.success(`Exporting image for ${config.title}…`);
  }

  return (
    <div
      className={`relative transition-all duration-200 ${
        isFullscreen
          ? "fixed inset-4 z-50 bg-surface border border-outline-variant/80 rounded-3xl p-6 shadow-2xl overflow-y-auto"
          : `${colSpanClasses[colSpan]} group`
      }`}
    >
      {/* Shell Header Controls (Hover Toolbar) */}
      <div className="absolute top-4 right-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-surface-container/90 backdrop-blur border border-outline-variant/60 rounded-xl p-1 shadow-md">
        {/* Pin */}
        <button
          type="button"
          onClick={onTogglePin}
          title={pinned ? "Unpin widget" : "Pin widget"}
          className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition-colors ${
            pinned ? "bg-amber-500/20 text-amber-400 font-black" : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[15px]">keep</span>
        </button>

        {/* Refresh */}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            title="Refresh widget data"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-xs text-on-surface-variant hover:text-blue-400 transition-colors"
          >
            <span className="material-symbols-outlined text-[15px]">refresh</span>
          </button>
        )}

        {/* Fullscreen */}
        <button
          type="button"
          onClick={() => setIsFullscreen((p) => !p)}
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-xs text-on-surface-variant hover:text-on-surface transition-colors"
        >
          <span className="material-symbols-outlined text-[15px]">
            {isFullscreen ? "fullscreen_exit" : "fullscreen"}
          </span>
        </button>

        {/* Export */}
        <button
          type="button"
          onClick={handleExportWidget}
          title="Export Widget"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-xs text-on-surface-variant hover:text-emerald-400 transition-colors"
        >
          <span className="material-symbols-outlined text-[15px]">download</span>
        </button>

        {/* Resize dropdown */}
        {onResize && (
          <select
            value={colSpan}
            onChange={(e) => onResize(Number(e.target.value) as 1 | 2 | 3 | 4)}
            title="Change column span"
            className="h-7 text-[10px] font-bold bg-transparent border-none text-on-surface-variant focus:outline-none cursor-pointer"
          >
            <option value={1}>1 col</option>
            <option value={2}>2 cols</option>
            <option value={3}>3 cols</option>
            <option value={4}>4 cols</option>
          </select>
        )}

        {/* Hide */}
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            title="Hide widget"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-xs text-on-surface-variant hover:text-red-400 transition-colors"
          >
            <span className="material-symbols-outlined text-[15px]">visibility_off</span>
          </button>
        )}
      </div>

      {/* Backdrop overlay for fullscreen */}
      {isFullscreen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
          onClick={() => setIsFullscreen(false)}
        />
      )}

      {/* Widget Content */}
      <div className="h-full">{children}</div>
    </div>
  );
}

export const WidgetShell = memo(WidgetShellInner);
