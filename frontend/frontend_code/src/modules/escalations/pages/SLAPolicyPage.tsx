import { useState } from "react";
import { toast } from "sonner";
import { useSlaPolicies, useCreateSlaPolicy, useDeleteSlaPolicy } from "../hooks/useEscalations";
import { Button } from "@/components/ui/Button";

interface SlaPolicyItem {
  id: string;
  category: string;
  department: string;
  priority: "P1 Critical" | "P2 High" | "P3 Medium";
  thresholdDays: number;
  recurrenceCount: number;
  recurrenceWindowDays: number;
  createdBy: string;
  status: "Active" | "Draft";
}

const MOCK_POLICIES: SlaPolicyItem[] = [
  { id: "sla-1", category: "BBMP Roads & Infrastructure", department: "BBMP Roads", priority: "P1 Critical", thresholdDays: 15, recurrenceCount: 3, recurrenceWindowDays: 180, createdBy: "Analyst Admin", status: "Active" },
  { id: "sla-2", category: "BWSSB Water Main Leakage", department: "BWSSB Water", priority: "P1 Critical", thresholdDays: 7, recurrenceCount: 2, recurrenceWindowDays: 90, createdBy: "Analyst Admin", status: "Active" },
  { id: "sla-3", category: "BESCOM Transformer & Grid Fault", department: "BESCOM Electricity", priority: "P1 Critical", thresholdDays: 5, recurrenceCount: 3, recurrenceWindowDays: 120, createdBy: "Analyst Admin", status: "Active" },
  { id: "sla-4", category: "BBMP Public Sanitation Pileup", department: "BBMP Sanitation", priority: "P2 High", thresholdDays: 10, recurrenceCount: 4, recurrenceWindowDays: 180, createdBy: "Analyst Admin", status: "Active" },
  { id: "sla-5", category: "Feeder Pillar & Street Lighting", department: "BESCOM Electricity", priority: "P2 High", thresholdDays: 7, recurrenceCount: 3, recurrenceWindowDays: 90, createdBy: "Analyst Admin", status: "Active" },
];

export function SLAPolicyPage() {
  const { data: apiPolicies = [] } = useSlaPolicies();
  const createPolicyMutation = useCreateSlaPolicy();
  const deletePolicyMutation = useDeleteSlaPolicy();

  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state for creating SLA Policy
  const [policyCategory, setPolicyCategory] = useState("");
  const [policyDept, setPolicyDept] = useState("BBMP Roads & Infrastructure");
  const [policyPriority, setPolicyPriority] = useState<"P1 Critical" | "P2 High" | "P3 Medium">("P1 Critical");
  const [policyThreshold, setPolicyThreshold] = useState("7");
  const [policyRecurrence, setPolicyRecurrence] = useState("3");
  const [policyWindow, setPolicyWindow] = useState("90");

  const combinedPolicies: SlaPolicyItem[] = apiPolicies.length > 0
    ? apiPolicies.map((p) => ({
        id: p.id,
        category: p.category,
        department: p.department || "Public Works",
        priority: "P1 Critical",
        thresholdDays: p.thresholdDays,
        recurrenceCount: p.recurrenceCount,
        recurrenceWindowDays: p.recurrenceWindowDays,
        createdBy: p.createdBy || "Analyst Admin",
        status: "Active",
      }))
    : MOCK_POLICIES;

  const handleDelete = (id: string) => {
    deletePolicyMutation.mutate(id, {
      onSuccess: () => toast.success("SLA Policy deleted successfully."),
    });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!policyCategory.trim()) {
      toast.error("Please enter a category name.");
      return;
    }
    createPolicyMutation.mutate(
      {
        category: policyCategory,
        thresholdDays: Number(policyThreshold),
        recurrenceCount: Number(policyRecurrence),
        recurrenceWindowDays: Number(policyWindow),
        department: policyDept,
      },
      {
        onSuccess: () => {
          setIsModalOpen(false);
          setPolicyCategory("");
          toast.success(`SLA Policy for "${policyCategory}" Created Successfully!`);
        },
      }
    );
  };

  const handleExport = () => {
    toast.success("Exporting SLA Policies to CSV...");
  };

  const filteredPolicies = combinedPolicies.filter((p) => {
    const matchesSearch =
      p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.createdBy.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPriority = priorityFilter === "ALL" || p.priority === priorityFilter;
    return matchesSearch && matchesPriority;
  });

  return (
    <div className="space-y-6 pb-12 font-sans text-on-surface">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl sm:text-4xl font-black text-on-surface tracking-tight">
              SLA Governance Policies
            </h1>
            <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30 text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              POLICY ENGINE ACTIVE
            </span>
          </div>
          <p className="text-body-sm text-on-surface-variant mt-1 font-medium">
            Define resolution deadlines, auto-escalation thresholds, and penalty rules per department.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-11 px-5 shadow-md flex items-center gap-2 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add_moderator</span>
          New SLA Policy
        </Button>
      </div>

      {/* ── KPI Summary Cards ───────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">TOTAL POLICIES</span>
            <span className="material-symbols-outlined text-blue-500 text-[20px]">policy</span>
          </div>
          <p className="text-3xl font-black text-on-surface">{combinedPolicies.length}</p>
          <p className="text-[11px] text-emerald-400 font-bold">100% Active Enforced</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">ESCALATION RULES</span>
            <span className="material-symbols-outlined text-red-500 text-[20px]">warning</span>
          </div>
          <p className="text-3xl font-black text-red-500">42</p>
          <p className="text-[11px] text-on-surface-variant font-medium">Auto-triggers active</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">AVG THRESHOLD</span>
            <span className="material-symbols-outlined text-amber-500 text-[20px]">timer</span>
          </div>
          <p className="text-3xl font-black text-on-surface">7.5 Days</p>
          <p className="text-[11px] text-on-surface-variant font-medium">Target completion</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">COMPLIANCE RATE</span>
            <span className="material-symbols-outlined text-emerald-500 text-[20px]">verified</span>
          </div>
          <p className="text-3xl font-black text-emerald-400">92.8%</p>
          <p className="text-[11px] text-emerald-400 font-bold">On-time SLA resolution</p>
        </div>
      </div>

      {/* ── Information Banner ─────────────────────────────────────────── */}
      <div className="bg-surface rounded-3xl border border-blue-500/40 p-5 shadow-lg flex items-start gap-3.5 relative overflow-hidden">
        <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold shrink-0 shadow-md">
          <span className="material-symbols-outlined text-[22px]">info</span>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-black text-on-surface">SLA Governance Logic &amp; Automated Escalation</p>
          <p className="text-xs text-on-surface-variant font-medium leading-relaxed">
            SLA Policies define resolution deadlines per complaint category. Breached complaints auto-escalate to senior department heads. Chronic issues are flagged based on recurrence patterns within defined evaluation windows.
          </p>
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
              placeholder="Search policies by category, department, or author..."
              className="w-full pl-10 pr-9 py-2.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex items-center gap-3">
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

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExport}
              className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl h-10 px-4 hover:bg-surface-container-low"
            >
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      {/* ── Policies Table ─────────────────────────────────────────────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-container-low text-on-surface-variant font-black uppercase text-[10px] tracking-wider border-b border-outline-variant/40">
              <tr>
                <th className="py-3.5 px-5">Policy Category</th>
                <th className="py-3.5 px-5">Department</th>
                <th className="py-3.5 px-5">Priority</th>
                <th className="py-3.5 px-5">Threshold Days</th>
                <th className="py-3.5 px-5">Recurrence Window</th>
                <th className="py-3.5 px-5">Created By</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30 font-semibold">
              {filteredPolicies.map((p) => (
                <tr key={p.id} className="hover:bg-surface-container-low/60 transition-colors">
                  <td className="py-4 px-5 font-extrabold text-on-surface flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    {p.category}
                  </td>
                  <td className="py-4 px-5 text-on-surface-variant">{p.department}</td>
                  <td className="py-4 px-5">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-red-500/10 text-red-400 border border-red-500/30">
                      {p.priority}
                    </span>
                  </td>
                  <td className="py-4 px-5 font-mono text-on-surface">{p.thresholdDays} Days</td>
                  <td className="py-4 px-5 font-mono text-on-surface-variant">{p.recurrenceCount}x in {p.recurrenceWindowDays} Days</td>
                  <td className="py-4 px-5 text-on-surface">{p.createdBy}</td>
                  <td className="py-4 px-5">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      {p.status}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="text-xs font-extrabold text-red-500 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── New Policy Modal ───────────────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-outline-variant/60 text-on-surface space-y-5 animate-scale-in">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <h3 className="text-lg font-black text-on-surface">Create Governance SLA Policy</h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-on-surface-variant hover:text-on-surface text-xl">
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs font-bold">
              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">CATEGORY / POLICY NAME *</label>
                <input
                  type="text"
                  required
                  value={policyCategory}
                  onChange={(e) => setPolicyCategory(e.target.value)}
                  placeholder="e.g. Broken Water Pipeline Emergency"
                  className="w-full px-4 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                />
              </div>

              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">TARGET DEPARTMENT</label>
                <select
                  value={policyDept}
                  onChange={(e) => setPolicyDept(e.target.value)}
                  className="w-full px-3.5 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                >
                  <option value="BBMP Roads & Infrastructure">BBMP Roads &amp; Infrastructure</option>
                  <option value="BWSSB Water Supply">BWSSB Water Supply</option>
                  <option value="BESCOM Electricity">BESCOM Electricity</option>
                  <option value="BBMP Public Sanitation">BBMP Public Sanitation</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">PRIORITY LEVEL</label>
                <select
                  value={policyPriority}
                  onChange={(e) => setPolicyPriority(e.target.value as any)}
                  className="w-full px-3.5 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface font-mono"
                >
                  <option value="P1 Critical">P1 Critical (SLA &lt; 48h)</option>
                  <option value="P2 High">P2 High (SLA &lt; 7 Days)</option>
                  <option value="P3 Medium">P3 Medium (SLA &lt; 15 Days)</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">THRESHOLD (DAYS) *</label>
                  <input
                    type="number"
                    required
                    value={policyThreshold}
                    onChange={(e) => setPolicyThreshold(e.target.value)}
                    className="w-full px-3 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">RECURRENCE COUNT</label>
                  <input
                    type="number"
                    value={policyRecurrence}
                    onChange={(e) => setPolicyRecurrence(e.target.value)}
                    className="w-full px-3 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">EVAL WINDOW (DAYS)</label>
                  <input
                    type="number"
                    value={policyWindow}
                    onChange={(e) => setPolicyWindow(e.target.value)}
                    className="w-full px-3 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-outline-variant/30 flex items-center justify-end gap-3">
                <Button type="button" variant="outline" size="md" onClick={() => setIsModalOpen(false)} className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl h-10 px-4">
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="md" isLoading={createPolicyMutation.isPending} className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md">
                  Publish SLA Policy
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SLAPolicyPage;
