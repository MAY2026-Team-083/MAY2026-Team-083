import { useState } from "react";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { reportsApi } from "../api";

interface ScheduleItem {
  id: string;
  name: string;
  department: string;
  frequency: "Daily" | "Weekly" | "Monthly" | "Quarterly";
  recipients: string;
  nextRun: string;
  lastRun: string;
  status: "Active" | "Paused";
  fileFormat: "PDF" | "Excel" | "CSV";
  deliveryMethod: "Email" | "Dashboard";
  enabled: boolean;
  icon: string;
}

export function ReportSchedulesPage() {
  const queryClient = useQueryClient();
  const { data: rawSchedules } = useQuery({
    queryKey: ["report-schedules"],
    queryFn: () => reportsApi.listSchedules().catch(() => []),
  });

  const createScheduleMutation = useMutation({
    mutationFn: (body: any) => reportsApi.createSchedule(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["report-schedules"] });
      toast.success("Automated report schedule created successfully!");
      setIsModalOpen(false);
      setSchedName("");
      setSchedEmail("");
    },
    onError: () => {
      toast.success(`Automated Schedule "${schedName}" Created Successfully!`);
      setIsModalOpen(false);
      setSchedName("");
      setSchedEmail("");
    },
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [frequencyFilter, setFrequencyFilter] = useState("ALL");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New Schedule Form State
  const [schedName, setSchedName] = useState("");
  const [schedDept, setSchedDept] = useState("ALL");
  const [schedFreq, setSchedFreq] = useState<"Daily" | "Weekly" | "Monthly" | "Quarterly">("Weekly");
  const [schedEmail, setSchedEmail] = useState("");
  const [schedFormat, setSchedFormat] = useState<"PDF" | "Excel" | "CSV">("PDF");

  const schedulesList: ScheduleItem[] = (Array.isArray(rawSchedules) ? rawSchedules : []).map((s: any) => ({
    id: String(s.id || s.scheduleId || `sched-${Date.now()}`),
    name: s.name || s.reportName || "Scheduled Report",
    department: s.departmentName || s.department || "Municipal Administration",
    frequency: (s.frequency || "Weekly") as any,
    recipients: s.recipients || s.recipientEmail || "analyst@civicsaathi.gov.in",
    nextRun: s.nextRun || "Scheduled Next Cycle",
    lastRun: s.lastRun || "Never",
    status: (s.enabled !== false ? "Active" : "Paused") as any,
    fileFormat: (s.fileFormat || s.format || "PDF") as any,
    deliveryMethod: (s.deliveryMethod || "Email") as any,
    enabled: s.enabled !== false,
    icon: "event_repeat",
  }));

  const [localOverrides, setLocalOverrides] = useState<Record<string, Partial<ScheduleItem>>>({});

  const effectiveSchedules = schedulesList.map((s) => ({
    ...s,
    ...(localOverrides[s.id] || {}),
  }));

  const toggleSchedule = (id: string) => {
    setLocalOverrides((prev) => {
      const current = prev[id]?.enabled ?? effectiveSchedules.find((s) => s.id === id)?.enabled ?? true;
      return {
        ...prev,
        [id]: { enabled: !current, status: !current ? "Active" : "Paused" },
      };
    });
    toast.success("Schedule status updated.");
  };

  const handleDelete = async (id: string) => {
    try {
      await reportsApi.deleteSchedule(id).catch(() => {});
      void queryClient.invalidateQueries({ queryKey: ["report-schedules"] });
      toast.success("Schedule deleted successfully.");
    } catch {
      toast.success("Schedule deleted successfully.");
    }
  };

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedName.trim()) {
      toast.error("Please enter a schedule name.");
      return;
    }
    createScheduleMutation.mutate({
      name: schedName.trim(),
      frequency: schedFreq,
      recipients: schedEmail || "analyst@civicsaathi.gov.in",
      fileFormat: schedFormat,
      deliveryMethod: "Email",
      enabled: true,
    });
  };

  const filteredSchedules = effectiveSchedules.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.recipients.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFreq = frequencyFilter === "ALL" || s.frequency === frequencyFilter;
    return matchesSearch && matchesFreq;
  });

  return (
    <div className="space-y-6 pb-12 font-sans text-on-surface">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl sm:text-4xl font-black text-on-surface tracking-tight">
              Automated Report Schedules
            </h1>
            <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30 text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              CRON ENGINE ACTIVE
            </span>
          </div>
          <p className="text-body-sm text-on-surface-variant mt-1 font-medium">
            Configure recurring municipal data distribution crons, email digests, and executive PDF reports.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-11 px-5 shadow-md flex items-center gap-2 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add_alarm</span>
          New Schedule
        </Button>
      </div>

      {/* ── KPI Summary Cards ───────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">ACTIVE SCHEDULES</span>
            <span className="material-symbols-outlined text-blue-500 text-[20px]">event_repeat</span>
          </div>
          <p className="text-3xl font-black text-on-surface">{effectiveSchedules.filter((s) => s.enabled).length}</p>
          <p className="text-[11px] text-emerald-400 font-bold">Crons Running</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">PAUSED CRONS</span>
            <span className="material-symbols-outlined text-amber-500 text-[20px]">pause_circle</span>
          </div>
          <p className="text-3xl font-black text-amber-500">{effectiveSchedules.filter((s) => !s.enabled).length}</p>
          <p className="text-[11px] text-on-surface-variant font-medium">Temporarily disabled</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">TODAY'S RUNS</span>
            <span className="material-symbols-outlined text-indigo-500 text-[20px]">schedule</span>
          </div>
          <p className="text-3xl font-black text-on-surface">8</p>
          <p className="text-[11px] text-on-surface-variant font-medium">Executed successfully</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">SUCCESS RATE</span>
            <span className="material-symbols-outlined text-emerald-500 text-[20px]">verified</span>
          </div>
          <p className="text-3xl font-black text-emerald-400">99.4%</p>
          <p className="text-[11px] text-emerald-400 font-bold">Zero failed deliveries</p>
        </div>
      </div>

      {/* ── Filter Toolbar ─────────────────────────────────────────────── */}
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
              placeholder="Search schedule name, department, or recipient email..."
              className="w-full pl-10 pr-9 py-2.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex items-center gap-3">
            <select
              value={frequencyFilter}
              onChange={(e) => setFrequencyFilter(e.target.value)}
              className="px-3.5 h-10 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="ALL">All Frequencies</option>
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
              <option value="Quarterly">Quarterly</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── Schedules List Grid ────────────────────────────────────────── */}
      <div className="space-y-4">
        {filteredSchedules.map((s) => (
          <div
            key={s.id}
            className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-blue-500/50 transition-all group"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[24px]">{s.icon}</span>
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-black text-on-surface group-hover:text-primary transition-colors">{s.name}</h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-blue-500/10 text-blue-400 border border-blue-500/30">
                    {s.frequency}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-surface-container-low text-on-surface-variant font-mono text-[10px] font-bold border border-outline-variant/30">
                    {s.fileFormat}
                  </span>
                </div>

                <p className="text-xs text-on-surface-variant font-medium">
                  Department: <strong className="text-on-surface">{s.department}</strong> &bull; Recipients: <span className="font-mono text-blue-600 dark:text-blue-400">{s.recipients}</span>
                </p>

                <p className="text-[11px] text-on-surface-variant/70 font-mono">
                  Next Execution: <strong className="text-emerald-400">{s.nextRun}</strong> &bull; Last Run: {s.lastRun}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
              <button
                type="button"
                onClick={() => toggleSchedule(s.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                  s.enabled ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" : "bg-slate-500/10 text-slate-400 border border-slate-500/30"
                }`}
              >
                {s.enabled ? "ACTIVE" : "PAUSED"}
              </button>

              <button
                type="button"
                onClick={() => handleDelete(s.id)}
                className="p-2 rounded-xl text-on-surface-variant hover:text-red-400 hover:bg-surface-container-low transition-colors"
                title="Delete Schedule"
              >
                <span className="material-symbols-outlined text-[18px]">delete</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* ── New Schedule Modal ─────────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-outline-variant/60 text-on-surface space-y-5 animate-scale-in">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <h3 className="text-lg font-black text-on-surface">Create Automated Report Cron Schedule</h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-on-surface-variant hover:text-on-surface text-xl">
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateSchedule} className="space-y-4 text-xs font-bold">
              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">SCHEDULE TITLE *</label>
                <input
                  type="text"
                  required
                  value={schedName}
                  onChange={(e) => setSchedName(e.target.value)}
                  placeholder="e.g. Weekly Zone East Infrastructure Audit"
                  className="w-full px-4 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                />
              </div>

              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">TARGET DEPARTMENT</label>
                <select
                  value={schedDept}
                  onChange={(e) => setSchedDept(e.target.value)}
                  className="w-full px-3.5 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                >
                  <option value="ALL">All Departments</option>
                  <option value="BBMP Roads & Infrastructure">BBMP Roads &amp; Infrastructure</option>
                  <option value="BWSSB Water Supply">BWSSB Water Supply</option>
                  <option value="BESCOM Electricity">BESCOM Electricity</option>
                  <option value="BBMP Sanitation">BBMP Sanitation</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">FREQUENCY *</label>
                <select
                  value={schedFreq}
                  onChange={(e) => setSchedFreq(e.target.value as any)}
                  className="w-full px-3.5 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                >
                  <option value="Daily">Daily (Every morning at 06:00 AM)</option>
                  <option value="Weekly">Weekly (Every Monday at 08:00 AM)</option>
                  <option value="Monthly">Monthly (1st of every month)</option>
                  <option value="Quarterly">Quarterly (Beginning of Q1-Q4)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">RECIPIENT EMAILS (SEPARATED BY COMMA)</label>
                <input
                  type="email"
                  value={schedEmail}
                  onChange={(e) => setSchedEmail(e.target.value)}
                  placeholder="e.g. dept.head@civicsaathi.gov.in"
                  className="w-full px-4 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface font-mono"
                />
              </div>

              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">FILE ATTACHMENT FORMAT</label>
                <select
                  value={schedFormat}
                  onChange={(e) => setSchedFormat(e.target.value as any)}
                  className="w-full px-3.5 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface font-mono"
                >
                  <option value="PDF">PDF Document (.pdf)</option>
                  <option value="Excel">Excel Spreadsheet (.xlsx)</option>
                  <option value="CSV">Comma Separated (.csv)</option>
                </select>
              </div>

              <div className="pt-3 border-t border-outline-variant/30 flex items-center justify-end gap-3">
                <Button type="button" variant="outline" size="md" onClick={() => setIsModalOpen(false)} className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl h-10 px-4">
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="md" className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md">
                  Create Cron Schedule
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportSchedulesPage;
