// ─────────────────────────────────────────────────────────────────────────────
// ReportBuilderDrawer — Custom Report Builder with schedule & export options
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useState } from "react";
import { toast } from "sonner";
import { WIDGET_REGISTRY } from "../constants/analytics.constants";

interface ReportBuilderDrawerProps {
  open: boolean;
  onClose: () => void;
}

function ReportBuilderDrawerInner({ open, onClose }: ReportBuilderDrawerProps) {
  const [selectedWidgets, setSelectedWidgets] = useState<string[]>(["kpis", "complaint_volume", "department_performance"]);
  const [reportFormat, setReportFormat] = useState<"pdf" | "excel" | "csv">("pdf");
  const [scheduleFrequency, setScheduleFrequency] = useState<"none" | "daily" | "weekly" | "monthly">("none");
  const [recipients, setRecipients] = useState("commissioner@bbmp.gov.in, analyst@civicsaathi.gov.in");

  if (!open) return null;

  function toggleWidget(id: string) {
    setSelectedWidgets((prev) =>
      prev.includes(id) ? prev.filter((w) => w !== id) : [...prev, id]
    );
  }

  function handleGenerateReport() {
    toast.success(`Generating report with ${selectedWidgets.length} sections (${reportFormat.toUpperCase()})...`);
    onClose();
  }

  function handleSaveSchedule() {
    toast.success(`Scheduled ${scheduleFrequency} report distribution saved.`);
    onClose();
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/60 z-40 backdrop-blur-xs" onClick={onClose} />

      {/* Drawer */}
      <div className="fixed top-0 right-0 bottom-0 w-full sm:w-[500px] bg-surface border-l border-outline-variant/60 z-50 p-6 shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-outline-variant/40">
            <div>
              <h3 className="text-xl font-black text-on-surface">Municipal Report Builder</h3>
              <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                Generate executive BI summaries & automated schedules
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

          {/* Section 1: Choose Widgets */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-on-surface uppercase tracking-wider">
              1. Select Report Sections ({selectedWidgets.length} selected)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
              {WIDGET_REGISTRY.map((w) => {
                const isSelected = selectedWidgets.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => toggleWidget(w.id)}
                    className={`p-2.5 rounded-xl border text-left text-xs font-bold transition-all flex items-center justify-between ${
                      isSelected
                        ? "bg-blue-500/10 border-blue-500/40 text-blue-400"
                        : "bg-surface-container-low border-outline-variant/40 text-on-surface-variant"
                    }`}
                  >
                    <span className="truncate pr-1">{w.title}</span>
                    <span>{isSelected ? "✓" : "+"}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Format & Schedule */}
          <div className="space-y-4 pt-2 border-t border-outline-variant/30">
            <h4 className="text-xs font-black text-on-surface uppercase tracking-wider">
              2. Export Format & Automated Delivery
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black text-on-surface-variant uppercase block mb-1">
                  Format
                </label>
                <select
                  value={reportFormat}
                  onChange={(e) => setReportFormat(e.target.value as typeof reportFormat)}
                  className="w-full h-9 px-3 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none"
                >
                  <option value="pdf">PDF Document</option>
                  <option value="excel">Excel Workbook</option>
                  <option value="csv">CSV Data File</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-black text-on-surface-variant uppercase block mb-1">
                  Recurring Schedule
                </label>
                <select
                  value={scheduleFrequency}
                  onChange={(e) => setScheduleFrequency(e.target.value as typeof scheduleFrequency)}
                  className="w-full h-9 px-3 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none"
                >
                  <option value="none">One-time Export</option>
                  <option value="daily">Daily Briefing (08:00 AM)</option>
                  <option value="weekly">Weekly Summary (Mon AM)</option>
                  <option value="monthly">Monthly Executive Report</option>
                </select>
              </div>
            </div>

            {scheduleFrequency !== "none" && (
              <div className="space-y-1">
                <label className="text-[10px] font-black text-on-surface-variant uppercase block">
                  Email Recipients
                </label>
                <input
                  type="text"
                  value={recipients}
                  onChange={(e) => setRecipients(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none"
                  placeholder="Comma separated emails"
                />
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-6 border-t border-outline-variant/30 flex items-center justify-end gap-3 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-outline-variant/60 text-xs font-bold text-on-surface-variant hover:text-on-surface"
          >
            Cancel
          </button>

          {scheduleFrequency !== "none" ? (
            <button
              type="button"
              onClick={handleSaveSchedule}
              className="px-5 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-black shadow-md hover:bg-purple-700"
            >
              Save Schedule
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGenerateReport}
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-black shadow-md hover:bg-blue-700"
            >
              Download Report
            </button>
          )}
        </div>
      </div>
    </>
  );
}

export const ReportBuilderDrawer = memo(ReportBuilderDrawerInner);
