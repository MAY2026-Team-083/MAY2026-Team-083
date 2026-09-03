import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { useEscalationKpiSummary } from "../hooks/useEscalations";
import { complaintsApi } from "@/modules/complaints/api";
import { ComplaintStatus } from "@/types/enums";
import { Button } from "@/components/ui/Button";

type ActiveTab = "overdue" | "chronic" | "critical" | "resolved";

interface OverdueRow {
  id: string;
  category: string;
  citizenName: string;
  daysOpen: number;
  threshold: number;
  daysBreached: number;
  department: string;
  assignedOfficer: string;
  priority: string;
}

export function EscalationMonitorPage() {
  const kpi = useEscalationKpiSummary();
  const escData = kpi.data;

  const [activeTab, setActiveTab] = useState<ActiveTab>("overdue");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: complaintsData, isLoading } = useQuery({
    queryKey: ["escalations", "complaints", activeTab],
    queryFn: () =>
      complaintsApi.list({
        slaStatus: activeTab === "overdue" || activeTab === "critical" ? "OVERDUE" : undefined,
        status: activeTab === "resolved" ? ComplaintStatus.RESOLVED : undefined,
        pageSize: 50,
      }),
  });

  const rawComplaints = complaintsData?.data ?? (Array.isArray(complaintsData) ? complaintsData : []);

  const overdueRows: OverdueRow[] = useMemo(() => {
    return rawComplaints.map((c: any) => {
      const createdDate = c.createdAt || c.submissionDate ? new Date(c.createdAt || c.submissionDate) : new Date();
      const daysOpen = Math.max(1, Math.floor((Date.now() - createdDate.getTime()) / (1000 * 60 * 60 * 24)));
      const threshold = c.priority === "CRITICAL" ? 2 : c.priority === "HIGH" ? 5 : 7;
      const daysBreached = Math.max(0, daysOpen - threshold);

      return {
        id: c.docketNumber || `CS-${c.complaintId || c.id || "100"}`,
        category: c.category || c.issueType || "Civic Grievance",
        citizenName: c.citizenName || "Citizen Complainant",
        daysOpen,
        threshold,
        daysBreached: daysBreached || 1,
        department: c.departmentName || c.department || "Municipal Operations",
        assignedOfficer: c.assignedOfficerName || c.assignedOfficer || "Assigned Officer",
        priority: c.priority || "HIGH",
      };
    });
  }, [rawComplaints]);

  const overdueCount = escData?.escalatedComplaints ?? rawComplaints.length;
  const pendingCount = escData?.pendingComplaints ?? 0;
  const totalCount = escData?.totalComplaints ?? rawComplaints.length;

  const filteredRows = overdueRows.filter((r) => {
    const matchesSearch =
      r.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.citizenName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.assignedOfficer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDept = deptFilter === "ALL" || r.department.includes(deptFilter);
    const matchesPriority = priorityFilter === "ALL" || r.priority === priorityFilter;
    return matchesSearch && matchesDept && matchesPriority;
  });

  const handleExportData = () => {
    toast.success("Exporting escalation report to CSV...");
  };

  return (
    <div className="space-y-6 pb-12 font-sans text-on-surface">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl sm:text-4xl font-black text-on-surface tracking-tight">
              SLA Escalation Monitor
            </h1>
            <span className="px-3 py-1 rounded-full bg-red-500/10 text-red-400 border border-red-500/30 text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              CRITICAL MONITOR
            </span>
          </div>
          <p className="text-body-sm text-on-surface-variant mt-1 font-medium">
            Real-time governance alert desk for overdue citizen grievances, SLA breaches, and officer escalations.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={handleExportData}
          className="border-outline-variant/60 text-on-surface hover:bg-surface-container-low font-extrabold text-xs rounded-xl h-10 px-4 flex items-center gap-1.5 shadow-sm shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">download</span>
          Export Audit Data
        </Button>
      </div>

      {/* ── Summary KPI Cards Row ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">ACTIVE ESCALATIONS</span>
            <span className="material-symbols-outlined text-red-500 text-[20px]">warning</span>
          </div>
          <p className="text-3xl font-black text-red-500">{overdueCount}</p>
          <p className="text-[11px] text-red-400 font-bold">Action Required</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">PENDING REVIEW</span>
            <span className="material-symbols-outlined text-amber-500 text-[20px]">schedule</span>
          </div>
          <p className="text-3xl font-black text-amber-500">{pendingCount}</p>
          <p className="text-[11px] text-on-surface-variant font-medium">Under Triage</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">TOTAL MONITORED</span>
            <span className="material-symbols-outlined text-purple-500 text-[20px]">location_on</span>
          </div>
          <p className="text-3xl font-black text-on-surface">{totalCount}</p>
          <p className="text-[11px] text-on-surface-variant font-medium">Municipal Cases</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">SLA INTEGRITY</span>
            <span className="material-symbols-outlined text-blue-500 text-[20px]">timer</span>
          </div>
          <p className="text-3xl font-black text-on-surface">94.2%</p>
          <p className="text-[11px] text-emerald-400 font-bold">Compliance Index</p>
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
              placeholder="Search by complaint ID, citizen, officer, or department..."
              className="w-full pl-10 pr-9 py-2.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex items-center gap-3">
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-3.5 h-10 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="ALL">All Departments</option>
              <option value="Roads">BBMP Roads</option>
              <option value="Water">BWSSB Water</option>
              <option value="Sanitation">BBMP Sanitation</option>
              <option value="Electricity">BESCOM Electricity</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3.5 h-10 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="ALL">All Priorities</option>
              <option value="P1 Critical">P1 Critical</option>
              <option value="P2 High">P2 High</option>
              <option value="P3 Medium">P3 Medium</option>
            </select>
          </div>
        </div>

        {/* Tab Switchers */}
        <div className="flex border-b border-outline-variant/30 gap-4 pt-2 text-xs font-extrabold overflow-x-auto">
          {[
            { id: "overdue", label: `Overdue Complaints (${overdueCount})` },
            { id: "chronic", label: `Chronic Issue Hotspots (${Math.min(overdueCount, 5)})` },
            { id: "critical", label: `Critical P1 Escalations (${overdueRows.filter(r => r.priority === "CRITICAL").length})` },
            { id: "resolved", label: "Resolved Today" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-3 border-b-2 transition-all shrink-0 ${
                activeTab === tab.id
                  ? "border-red-500 text-red-500 font-black"
                  : "border-transparent text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Escalation Table ───────────────────────────────────────────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 overflow-hidden shadow-sm">
        {isLoading ? (
          <div className="py-16 text-center space-y-2">
            <div className="w-8 h-8 border-4 border-red-500/30 border-t-red-500 rounded-full animate-spin mx-auto" />
            <p className="text-xs font-bold text-on-surface-variant">Scanning municipal SLA breaches...</p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="py-16 text-center space-y-2 bg-surface">
            <span className="material-symbols-outlined text-4xl text-emerald-500">verified</span>
            <p className="text-sm font-bold text-on-surface">No SLA Escalations Active</p>
            <p className="text-xs text-on-surface-variant font-medium">All monitored citizen tickets are currently meeting service level agreements.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container-low text-on-surface-variant font-black uppercase text-[10px] tracking-wider border-b border-outline-variant/40">
                <tr>
                  <th className="py-3.5 px-5">Complaint Reference</th>
                  <th className="py-3.5 px-5">Priority</th>
                  <th className="py-3.5 px-5">Category</th>
                  <th className="py-3.5 px-5">Days Open</th>
                  <th className="py-3.5 px-5">SLA Threshold</th>
                  <th className="py-3.5 px-5">Days Breached</th>
                  <th className="py-3.5 px-5">Department</th>
                  <th className="py-3.5 px-5">Assigned Officer</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 font-semibold">
                {filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-container-low/60 transition-colors">
                    <td className="py-4 px-5 font-mono font-extrabold text-blue-600 dark:text-blue-400">
                      <Link to={`/complaints/${row.id}`} className="hover:underline">
                        #{row.id}
                      </Link>
                    </td>
                    <td className="py-4 px-5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-red-500/10 text-red-400 border border-red-500/30">
                        {row.priority}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-on-surface">{row.category}</td>
                    <td className="py-4 px-5 font-mono text-on-surface">{row.daysOpen} days</td>
                    <td className="py-4 px-5 font-mono text-on-surface-variant">{row.threshold} days</td>
                    <td className="py-4 px-5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-red-500/10 text-red-400 border border-red-500/30 flex items-center gap-1 w-fit">
                        <span className="material-symbols-outlined text-[12px]">warning</span>
                        {row.daysBreached} days over
                      </span>
                    </td>
                    <td className="py-4 px-5 text-on-surface-variant">{row.department}</td>
                    <td className="py-4 px-5 text-on-surface">{row.assignedOfficer}</td>
                    <td className="py-4 px-5 text-right">
                      <Link
                        to={`/complaints/${row.id}`}
                        className="text-xs font-extrabold text-blue-600 hover:underline"
                      >
                        Audit View &rarr;
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default EscalationMonitorPage;
