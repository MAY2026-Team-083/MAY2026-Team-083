import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { reportsApi } from "../api";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { ReportType, ExportFormat } from "@/types/enums";

interface ReportItem {
  id: string | number;
  name: string;
  category: string;
  generatedBy: string;
  date: string;
  department: string;
  status: "Completed" | "Pending";
  fileFormat: "PDF" | "XLSX" | "CSV";
  size: string;
}

const DEFAULT_REPORTS: ReportItem[] = [
  { id: 1, name: "Department Performance Summary.pdf", category: "Performance", generatedBy: "Analyst Admin", date: "30 Jul 2026", department: "All Departments", status: "Completed", fileFormat: "PDF", size: "2.0 KB" },
  { id: 2, name: "City-wide SLA Compliance Audit.xlsx", category: "SLA", generatedBy: "Dr. Ananya Roy", date: "28 Jul 2026", department: "Public Sanitation", status: "Completed", fileFormat: "XLSX", size: "5.1 KB" },
];

export function ReportsPage() {
  const queryClient = useQueryClient();
  const { data: rawHistory } = useQuery({
    queryKey: ["reports", "history"],
    queryFn: () => reportsApi.reportHistory(),
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);

  // Generate Form State
  const [reportTitle, setReportTitle] = useState("");
  const [reportCategory, setReportCategory] = useState("Performance");
  const [targetDept, setTargetDept] = useState("ALL");
  const [exportFormat, setExportFormat] = useState("PDF");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const apiReportList = (rawHistory as any)?.data ?? [];
  const reportList: ReportItem[] = apiReportList.length > 0
    ? apiReportList.map((r: any) => ({
        id: r.reportId || r.id,
        name: `${r.reportType || "Report"}_${r.reportId}.${(r.exportFormat || "PDF").toLowerCase()}`,
        category: r.reportType || "General",
        generatedBy: "Government Analyst",
        date: r.generatedAt ? new Date(r.generatedAt).toLocaleDateString() : "Today",
        department: "Municipal Board",
        status: "Completed",
        fileFormat: (r.exportFormat || "PDF").toUpperCase(),
        size: "2.0 KB",
      }))
    : DEFAULT_REPORTS;

  const filteredReports = reportList.filter((rpt) => {
    const matchesSearch =
      rpt.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rpt.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rpt.generatedBy.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "ALL" || rpt.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleGenerateCustomReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTitle.trim()) {
      toast.error("Please enter a report title.");
      return;
    }
    setIsSubmitting(true);
    try {
      await reportsApi.generateReport({
        reportType: ReportType.DEPARTMENT_PERFORMANCE,
        timePeriod: "2026-08",
        exportFormat: (exportFormat === "XLSX" ? ExportFormat.XLSX : ExportFormat.PDF),
      });
      toast.success(`Report "${reportTitle}" generated successfully!`);
      queryClient.invalidateQueries({ queryKey: ["reports", "history"] });
      setIsGenerateModalOpen(false);
      setReportTitle("");
    } catch {
      toast.error("Failed to generate custom report.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownload = async (id: number | string, format: string = "pdf") => {
    toast.info(`Initiating official report download...`);
    try {
      const blob = await reportsApi.exportReport(id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report_${id}.${format.toLowerCase()}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Report downloaded successfully!");
    } catch {
      toast.error("Failed to download report file.");
    }
  };

  return (
    <div className="space-y-6 pb-12 font-sans text-on-surface">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl sm:text-4xl font-black text-on-surface tracking-tight">
              Reports &amp; Analytics Portal
            </h1>
            <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30 text-[11px] font-black uppercase tracking-wider">
              LIVE ARCHIVE
            </span>
          </div>
          <p className="text-body-sm text-on-surface-variant mt-1 font-medium">
            System oversight for municipal activity, automated governance audits, and custom report exports.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => setIsGenerateModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-11 px-5 shadow-md flex items-center gap-2 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add_chart</span>
          Generate Custom Report
        </Button>
      </div>

      {/* ── KPI Summary Cards ───────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">REPORTS GENERATED</span>
            <span className="material-symbols-outlined text-blue-500 text-[20px]">description</span>
          </div>
          <p className="text-3xl font-black text-on-surface">248</p>
          <p className="text-[11px] text-emerald-400 font-bold">↑ 12% vs last month</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">SCHEDULED CRONS</span>
            <span className="material-symbols-outlined text-indigo-500 text-[20px]">event_repeat</span>
          </div>
          <p className="text-3xl font-black text-on-surface">14</p>
          <p className="text-[11px] text-on-surface-variant font-medium">Auto-emailed weekly</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">AI FORECAST REPORTS</span>
            <span className="material-symbols-outlined text-amber-500 text-[20px]">auto_awesome</span>
          </div>
          <p className="text-3xl font-black text-amber-500">18</p>
          <p className="text-[11px] text-on-surface-variant font-medium">Predictive telemetry</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">EXPORTED FILES</span>
            <span className="material-symbols-outlined text-emerald-500 text-[20px]">file_download</span>
          </div>
          <p className="text-3xl font-black text-emerald-400">1,420</p>
          <p className="text-[11px] text-emerald-400 font-bold">PDF &amp; XLSX Downloads</p>
        </div>
      </div>

      {/* ── AI Recommendation Card ─────────────────────────────────────── */}
      <div className="bg-surface rounded-3xl border border-blue-500/40 p-6 shadow-xl space-y-4 relative overflow-hidden">
        <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center font-bold shadow-md">
              <span className="material-symbols-outlined text-[20px]">lightbulb</span>
            </div>
            <div>
              <h2 className="text-lg font-black text-on-surface">AI Infrastructure Brief: Zone West Smart Grid</h2>
              <p className="text-xs text-on-surface-variant font-medium">Automated telemetry analysis &amp; failure rate prediction</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-[10px] font-black tracking-wider uppercase border border-amber-500/30">
            HIGH CONFIDENCE
          </span>
        </div>

        <p className="text-xs text-on-surface-variant font-medium leading-relaxed">
          Data trends indicate <strong className="text-on-surface font-extrabold">78% of Street Light complaints</strong> originate from aging sub-stations in Zone West. A synchronized LED Smart Grid upgrade is projected to reduce maintenance calls by 62% annually.
        </p>

        <div className="flex items-center gap-3 pt-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => handleDownload(1, "pdf")}
            className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-9 px-4 shadow-md flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[16px]">download</span>
            Generate Full Brief PDF
          </Button>
          <Link to={ROUTES.REPORT_SCHEDULES} className="text-xs font-extrabold text-blue-600 hover:underline">
            Manage Schedules &rarr;
          </Link>
        </div>
      </div>

      {/* ── Filter Toolbar Container ───────────────────────────────────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px] pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reports by title, department, or author..."
              className="w-full pl-10 pr-9 py-2.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3.5 h-10 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="ALL">All Categories</option>
              <option value="Performance">Performance</option>
              <option value="Financial">Financial</option>
              <option value="Departments">Departments</option>
              <option value="Complaints">Complaints</option>
              <option value="SLA">SLA</option>
              <option value="Executive">Executive</option>
              <option value="Escalations">Escalations</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── Recent Reports Table ───────────────────────────────────────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 overflow-hidden shadow-sm">
        <div className="p-5 border-b border-outline-variant/40 flex items-center justify-between">
          <h3 className="text-base font-black text-on-surface">Recent Municipal Reports Archive</h3>
          <span className="text-xs font-bold text-on-surface-variant">{filteredReports.length} Reports Found</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container-low text-on-surface-variant font-black uppercase text-[10px] tracking-wider border-b border-outline-variant/40">
              <tr>
                <th className="py-3.5 px-5">Report Title</th>
                <th className="py-3.5 px-5">Category</th>
                <th className="py-3.5 px-5">Department</th>
                <th className="py-3.5 px-5">Author</th>
                <th className="py-3.5 px-5">Date</th>
                <th className="py-3.5 px-5">Size</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30 font-semibold">
              {filteredReports.map((rpt) => (
                <tr key={rpt.id} className="hover:bg-surface-container-low/60 transition-colors">
                  <td className="py-4 px-5 font-extrabold text-on-surface flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-blue-600 text-[18px]">description</span>
                    {rpt.name}
                  </td>
                  <td className="py-4 px-5">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-500/10 text-blue-400 border border-blue-500/30">
                      {rpt.category}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-on-surface-variant">{rpt.department}</td>
                  <td className="py-4 px-5 text-on-surface">{rpt.generatedBy}</td>
                  <td className="py-4 px-5 text-on-surface-variant font-mono text-[11px]">{rpt.date}</td>
                  <td className="py-4 px-5 font-mono text-on-surface-variant">{rpt.size}</td>
                  <td className="py-4 px-5 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownload(rpt.id, rpt.fileFormat)}
                      className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl h-8 px-3 hover:bg-surface-container-low"
                    >
                      Download
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Generate Custom Report Modal ────────────────────────────────── */}
      {isGenerateModalOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-outline-variant/60 text-on-surface space-y-5 animate-scale-in">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <h3 className="text-lg font-black text-on-surface">Generate Custom Governance Audit</h3>
              <button type="button" onClick={() => setIsGenerateModalOpen(false)} className="text-on-surface-variant hover:text-on-surface text-xl">
                &times;
              </button>
            </div>

            <form onSubmit={handleGenerateCustomReport} className="space-y-4 text-xs font-bold">
              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">REPORT TITLE *</label>
                <input
                  type="text"
                  required
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="e.g. Zone East Water Supply Infrastructure Audit"
                  className="w-full px-4 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                />
              </div>

              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">REPORT CATEGORY</label>
                <select
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value)}
                  className="w-full px-3.5 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                >
                  <option value="Performance">Performance</option>
                  <option value="Financial">Financial</option>
                  <option value="Departments">Departments</option>
                  <option value="Complaints">Complaints</option>
                  <option value="SLA">SLA</option>
                  <option value="Executive">Executive</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">TARGET DEPARTMENT</label>
                <select
                  value={targetDept}
                  onChange={(e) => setTargetDept(e.target.value)}
                  className="w-full px-3.5 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                >
                  <option value="ALL">All Departments</option>
                  <option value="ROADS">BBMP Roads &amp; Infrastructure</option>
                  <option value="WATER">BWSSB Water Supply</option>
                  <option value="SAN">BBMP Public Sanitation</option>
                  <option value="ELEC">BESCOM Electricity</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">EXPORT FORMAT</label>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value)}
                  className="w-full px-3.5 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface font-mono"
                >
                  <option value="PDF">PDF (Official Print Format)</option>
                  <option value="Excel">Excel Spreadsheet (.xlsx)</option>
                  <option value="CSV">Comma Separated (.csv)</option>
                </select>
              </div>

              <div className="pt-3 border-t border-outline-variant/30 flex items-center justify-end gap-3">
                <Button type="button" variant="outline" size="md" onClick={() => setIsGenerateModalOpen(false)} className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl h-10 px-4">
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="md" isLoading={isSubmitting} className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md">
                  Generate Report
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportsPage;
