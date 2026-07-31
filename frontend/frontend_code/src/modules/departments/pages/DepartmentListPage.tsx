import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";

interface DepartmentItem {
  id: string;
  name: string;
  code: string;
  icon: string;
  status: "Active" | "Inactive";
  headName: string;
  description: string;
  officersAssigned: number;
  openComplaints: number;
  avgResolution: string;
  slaPerformance: number;
  workload: "High" | "Normal" | "Low";
}

const DEPARTMENTS_DATA: DepartmentItem[] = [
  {
    id: "bbmp-roads",
    name: "BBMP Roads & Infrastructure",
    code: "DEPT-ROADS",
    icon: "build",
    status: "Active",
    headName: "Er. Ramesh Kumar (Chief Engineer)",
    description: "Civic road maintenance, pothole repair, and heavy civil infrastructure development.",
    officersAssigned: 24,
    openComplaints: 52,
    avgResolution: "4.2 days",
    slaPerformance: 88,
    workload: "High",
  },
  {
    id: "bwssb-water",
    name: "BWSSB Water Supply",
    code: "DEPT-WATER",
    icon: "water_drop",
    status: "Active",
    headName: "Priya Menon (Superintending Engineer)",
    description: "Potable water distribution, pipeline maintenance, and reservoir capacity management.",
    officersAssigned: 18,
    openComplaints: 28,
    avgResolution: "2.8 days",
    slaPerformance: 94,
    workload: "Normal",
  },
  {
    id: "bescom-electricity",
    name: "BESCOM Electricity",
    code: "DEPT-ELEC",
    icon: "bolt",
    status: "Active",
    headName: "K. V. Satish (Director Operations)",
    description: "Power grid maintenance, transformer maintenance, and street lighting energy control.",
    officersAssigned: 32,
    openComplaints: 42,
    avgResolution: "1.5 days",
    slaPerformance: 96,
    workload: "High",
  },
  {
    id: "bbmp-sanitation",
    name: "BBMP Public Sanitation",
    code: "DEPT-SAN",
    icon: "delete",
    status: "Active",
    headName: "Dr. Ananya Roy (Health Inspector)",
    description: "Solid waste collection, street sweeping, and public hygiene management.",
    officersAssigned: 22,
    openComplaints: 64,
    avgResolution: "3.1 days",
    slaPerformance: 82,
    workload: "High",
  },
  {
    id: "bwssb-sewerage",
    name: "BWSSB Underground Drainage",
    code: "DEPT-SEWER",
    icon: "water",
    status: "Inactive",
    headName: "Er. Suresh Patil",
    description: "Sewage treatment plants and main underground drainage pipeline maintenance.",
    officersAssigned: 0,
    openComplaints: 0,
    avgResolution: "N/A",
    slaPerformance: 0,
    workload: "Low",
  },
  {
    id: "bmtc-transport",
    name: "BMTC Transit Infrastructure",
    code: "DEPT-TRANS",
    icon: "directions_bus",
    status: "Active",
    headName: "Mahesh Sharma (General Manager)",
    description: "Bus shelter maintenance, transit station facilities, and corridor traffic signals.",
    officersAssigned: 12,
    openComplaints: 14,
    avgResolution: "2.1 days",
    slaPerformance: 91,
    workload: "Normal",
  },
];

export function DepartmentListPage() {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [workloadFilter, setWorkloadFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New Department Form State
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptCode, setNewDeptCode] = useState("");
  const [newDeptHead, setNewDeptHead] = useState("");
  const [newDeptDesc, setNewDeptDesc] = useState("");

  const filteredDepartments = DEPARTMENTS_DATA.filter((dept) => {
    const matchesSearch =
      dept.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dept.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dept.headName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || dept.status === statusFilter;
    const matchesWorkload = workloadFilter === "ALL" || dept.workload === workloadFilter;
    return matchesSearch && matchesStatus && matchesWorkload;
  });

  const handleCreateDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName || !newDeptCode) {
      toast.error("Please fill department name and code.");
      return;
    }
    toast.success(`Department ${newDeptName} Created Successfully!`);
    setIsAddModalOpen(false);
    setNewDeptName("");
    setNewDeptCode("");
    setNewDeptHead("");
    setNewDeptDesc("");
  };

  return (
    <div className="space-y-6 pb-12 font-sans text-on-surface">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl sm:text-4xl font-black text-on-surface tracking-tight">
              Department Management
            </h1>
            <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30 text-[11px] font-black uppercase tracking-wider">
              {DEPARTMENTS_DATA.length} ACTIVE DEPARTMENTS
            </span>
          </div>
          <p className="text-body-sm text-on-surface-variant mt-1 font-medium">
            Manage municipal departments, officer allocation, workload and operational performance.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => setIsAddModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-11 px-5 shadow-md flex items-center gap-2 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add_business</span>
          Add Department
        </Button>
      </div>

      {/* ── KPI Summary Cards Row ───────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">TOTAL DEPARTMENTS</span>
            <span className="material-symbols-outlined text-blue-500 text-[20px]">corporate_fare</span>
          </div>
          <p className="text-3xl font-black text-on-surface">6</p>
          <p className="text-[11px] text-emerald-400 font-bold">5 Fully Operational</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">ACTIVE OFFICERS</span>
            <span className="material-symbols-outlined text-indigo-500 text-[20px]">badge</span>
          </div>
          <p className="text-3xl font-black text-on-surface">108</p>
          <p className="text-[11px] text-on-surface-variant font-medium">Deployed across 52 Wards</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">OPEN COMPLAINTS</span>
            <span className="material-symbols-outlined text-amber-500 text-[20px]">assignment_late</span>
          </div>
          <p className="text-3xl font-black text-amber-500">200</p>
          <p className="text-[11px] text-on-surface-variant font-medium">Under active resolution</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">AVG RESOLUTION</span>
            <span className="material-symbols-outlined text-emerald-500 text-[20px]">timer</span>
          </div>
          <p className="text-3xl font-black text-emerald-400">2.8 Days</p>
          <p className="text-[11px] text-emerald-400 font-bold">92.4% SLA Compliance</p>
        </div>
      </div>

      {/* ── Filter & Search Toolbar ────────────────────────────────────── */}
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
              placeholder="Search departments, code, or nodal officer..."
              className="w-full pl-10 pr-9 py-2.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div className="flex items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 h-10 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>

            <select
              value={workloadFilter}
              onChange={(e) => setWorkloadFilter(e.target.value)}
              className="px-3.5 h-10 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="ALL">All Workload Levels</option>
              <option value="High">High Workload</option>
              <option value="Normal">Normal Workload</option>
              <option value="Low">Low Workload</option>
            </select>

            {/* View Mode Switcher */}
            <div className="flex items-center bg-surface-container-low p-1 rounded-2xl border border-outline-variant/60 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode("card")}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 transition-all ${
                  viewMode === "card" ? "bg-blue-600 text-white shadow-xs" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">grid_view</span>
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 transition-all ${
                  viewMode === "table" ? "bg-blue-600 text-white shadow-xs" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">table_rows</span>
                Table
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Department Grid / Table View ───────────────────────────────── */}
      {viewMode === "card" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDepartments.map((dept) => {
            const isActive = dept.status === "Active";
            return (
              <div
                key={dept.id}
                className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm flex flex-col justify-between hover:border-blue-500/50 hover:shadow-lg transition-all space-y-5 group"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200/60 shadow-sm group-hover:scale-105 transition-transform">
                      <span className="material-symbols-outlined text-[24px]">{dept.icon}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                        isActive ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" : "bg-slate-500/10 text-slate-400 border border-slate-500/30"
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${isActive ? "bg-emerald-500" : "bg-slate-400"}`} />
                      {dept.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-black text-on-surface leading-snug group-hover:text-primary transition-colors">
                      {dept.name}
                    </h3>
                    <p className="text-[11px] font-mono text-blue-600 dark:text-blue-400 font-extrabold mt-0.5">{dept.code}</p>
                    <p className="text-xs text-on-surface-variant font-medium mt-2 leading-relaxed">
                      {dept.description}
                    </p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-outline-variant/30 text-xs font-semibold">
                    <div className="flex items-center justify-between">
                      <span className="text-on-surface-variant">Nodal Head</span>
                      <span className="font-bold text-on-surface truncate max-w-[160px]">{dept.headName}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-on-surface-variant">Officers Deployed</span>
                      <span className="font-bold text-on-surface font-mono">{dept.officersAssigned}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-on-surface-variant">Open Complaints</span>
                      <span className="font-bold text-amber-500 font-mono">{dept.openComplaints}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-on-surface-variant">Avg Resolution SLA</span>
                      <span className="font-bold text-emerald-400 font-mono">{dept.avgResolution}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-outline-variant/30 flex items-center justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/departments/${dept.id}`)}
                    className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl h-9 px-3 hover:bg-surface-container-low"
                  >
                    View Details &rarr;
                  </Button>
                  <button
                    type="button"
                    onClick={() => toast.info(`Editing configuration for ${dept.name}...`)}
                    className="p-2 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
                    title="Edit Department"
                  >
                    <span className="material-symbols-outlined text-[18px]">edit</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-surface rounded-3xl border border-outline-variant/60 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-container-low text-on-surface-variant font-black uppercase text-[10px] tracking-wider border-b border-outline-variant/40">
                <tr>
                  <th className="py-3.5 px-5">Department Name</th>
                  <th className="py-3.5 px-5">Code</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5">Nodal Head</th>
                  <th className="py-3.5 px-5">Officers</th>
                  <th className="py-3.5 px-5">Open Complaints</th>
                  <th className="py-3.5 px-5">Avg SLA</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 font-semibold">
                {filteredDepartments.map((dept) => (
                  <tr key={dept.id} className="hover:bg-surface-container-low/60 transition-colors">
                    <td className="py-4 px-5 font-extrabold text-on-surface flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-blue-600 text-[18px]">{dept.icon}</span>
                      {dept.name}
                    </td>
                    <td className="py-4 px-5 font-mono text-blue-600 dark:text-blue-400 font-bold">{dept.code}</td>
                    <td className="py-4 px-5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${dept.status === "Active" ? "bg-emerald-500/10 text-emerald-400" : "bg-slate-500/10 text-slate-400"}`}>
                        {dept.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-on-surface">{dept.headName}</td>
                    <td className="py-4 px-5 font-mono text-on-surface">{dept.officersAssigned}</td>
                    <td className="py-4 px-5 font-mono text-amber-500 font-bold">{dept.openComplaints}</td>
                    <td className="py-4 px-5 font-mono text-emerald-400 font-bold">{dept.avgResolution}</td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(`/departments/${dept.id}`)}
                        className="text-xs font-extrabold text-blue-600 hover:underline"
                      >
                        View &rarr;
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Add Department Modal ────────────────────────────────────────── */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-outline-variant/60 text-on-surface space-y-5 animate-scale-in">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <h3 className="text-lg font-black text-on-surface">Add Municipal Department</h3>
              <button type="button" onClick={() => setIsAddModalOpen(false)} className="text-on-surface-variant hover:text-on-surface text-xl">
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateDepartment} className="space-y-4 text-xs font-bold">
              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">DEPARTMENT NAME *</label>
                <input
                  type="text"
                  required
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="e.g. BBMP Urban Forestry Division"
                  className="w-full px-4 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                />
              </div>

              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">DEPARTMENT CODE *</label>
                <input
                  type="text"
                  required
                  value={newDeptCode}
                  onChange={(e) => setNewDeptCode(e.target.value)}
                  placeholder="e.g. DEPT-FOREST"
                  className="w-full px-4 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface font-mono"
                />
              </div>

              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">NODAL HEAD OFFICER</label>
                <input
                  type="text"
                  value={newDeptHead}
                  onChange={(e) => setNewDeptHead(e.target.value)}
                  placeholder="e.g. Er. Rajesh Kumar"
                  className="w-full px-4 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                />
              </div>

              <div>
                <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">DEPARTMENT SCOPE &amp; RESPONSIBILITIES</label>
                <textarea
                  rows={3}
                  value={newDeptDesc}
                  onChange={(e) => setNewDeptDesc(e.target.value)}
                  placeholder="Describe municipal jurisdiction..."
                  className="w-full p-3.5 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                />
              </div>

              <div className="pt-3 border-t border-outline-variant/30 flex items-center justify-end gap-3">
                <Button type="button" variant="outline" size="md" onClick={() => setIsAddModalOpen(false)} className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl h-10 px-4">
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="md" className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md">
                  Create Department
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DepartmentListPage;
