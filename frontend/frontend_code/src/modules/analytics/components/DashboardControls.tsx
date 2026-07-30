// ─────────────────────────────────────────────────────────────────────────────
// Auto Refresh Control + Export Menu — top-right dashboard controls
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { RefreshInterval } from "../types/analytics.types";

// ── Auto Refresh ────────────────────────────────────────────────────────────

const INTERVALS: { value: RefreshInterval; label: string }[] = [
  { value: 0,       label: "Manual"  },
  { value: 30_000,  label: "30 sec"  },
  { value: 60_000,  label: "1 min"   },
  { value: 300_000, label: "5 min"   },
  { value: 900_000, label: "15 min"  },
];

interface AutoRefreshControlProps {
  onRefresh: () => void;
  lastUpdated?: Date;
}

function AutoRefreshControlInner({ onRefresh, lastUpdated }: AutoRefreshControlProps) {
  const [interval, setInterval_] = useState<RefreshInterval>(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (interval > 0 && !paused) {
      timerRef.current = setInterval(onRefresh, interval);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [interval, paused, onRefresh]);

  function handleManualRefresh() {
    onRefresh();
    toast.success("Dashboard refreshed.");
  }

  const ts = lastUpdated
    ? lastUpdated.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : null;

  return (
    <div className="flex items-center gap-2">
      {ts && (
        <span className="text-[10px] text-on-surface-variant font-medium hidden md:block">
          Updated {ts}
        </span>
      )}

      {/* Pause/Resume */}
      {interval > 0 && (
        <button
          type="button"
          aria-label={paused ? "Resume auto-refresh" : "Pause auto-refresh"}
          onClick={() => setPaused((p) => !p)}
          className="w-8 h-8 rounded-xl flex items-center justify-center border border-outline-variant/60 text-on-surface-variant hover:text-on-surface transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">
            {paused ? "play_arrow" : "pause"}
          </span>
        </button>
      )}

      {/* Refresh interval selector */}
      <select
        value={interval}
        onChange={(e) => {
          setInterval_(Number(e.target.value) as RefreshInterval);
          setPaused(false);
        }}
        aria-label="Auto-refresh interval"
        className="h-8 px-2.5 text-[10px] font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-blue-500/50"
      >
        {INTERVALS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.value === 0 ? "Manual" : `⟳ ${opt.label}`}
          </option>
        ))}
      </select>

      {/* Manual refresh */}
      <button
        type="button"
        aria-label="Refresh dashboard now"
        onClick={handleManualRefresh}
        className="w-8 h-8 rounded-xl flex items-center justify-center border border-outline-variant/60 text-on-surface-variant hover:text-blue-400 transition-colors"
      >
        <span className="material-symbols-outlined text-[16px]">refresh</span>
      </button>
    </div>
  );
}

export const AutoRefreshControl = memo(AutoRefreshControlInner);

// ── Export Menu ──────────────────────────────────────────────────────────────

interface ExportMenuProps {
  onExportCsv?: () => void;
  onExportPdf?: () => void;
  onExportPng?: () => void;
  onExportSvg?: () => void;
  onExportExcel?: () => void;
  onExportJson?: () => void;
  onPrint?: () => void;
}

function ExportMenuInner({
  onExportCsv, onExportPdf, onExportPng, onExportSvg, onExportExcel, onExportJson, onPrint,
}: ExportMenuProps) {
  const [open, setOpen] = useState(false);

  function triggerExport(label: string, action?: () => void) {
    setOpen(false);
    toast.success(`Generating ${label} download…`);
    action?.();
  }

  function handlePrint() {
    setOpen(false);
    window.print();
    onPrint?.();
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Export dashboard"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className="flex items-center gap-1.5 h-9 px-4 rounded-xl border border-outline-variant/60 text-xs font-extrabold text-on-surface hover:bg-surface-container-low transition-colors shadow-sm"
      >
        <span className="material-symbols-outlined text-[17px]">download</span>
        Export
        <span className="material-symbols-outlined text-[14px]">{open ? "expand_less" : "expand_more"}</span>
      </button>

      {open && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          {/* Menu */}
          <div
            role="menu"
            className="absolute right-0 top-10 z-50 bg-surface border border-outline-variant/60 rounded-2xl shadow-xl p-1.5 min-w-[180px] space-y-0.5"
          >
            {[
              { icon: "picture_as_pdf", label: "PDF Document", action: () => triggerExport("PDF", onExportPdf) },
              { icon: "table_view",     label: "CSV Spreadsheet", action: () => triggerExport("CSV", onExportCsv) },
              { icon: "grid_on",        label: "Excel Workbook", action: () => triggerExport("Excel", onExportExcel) },
              { icon: "image",          label: "PNG Image",    action: () => triggerExport("PNG", onExportPng) },
              { icon: "draw",           label: "SVG Vector",   action: () => triggerExport("SVG", onExportSvg) },
              { icon: "code",           label: "JSON Data",    action: () => triggerExport("JSON", onExportJson) },
              { icon: "print",          label: "Print Dashboard", action: handlePrint },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={item.action}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-on-surface hover:bg-surface-container-low transition-colors text-left"
              >
                <span className="material-symbols-outlined text-[17px] text-blue-400">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export const ExportMenu = memo(ExportMenuInner);
