import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { useDepartments, useCreateDepartment } from "../hooks/useDepartments";
import type { Department } from "../types";

const DEPARTMENT_ICON_MAP: Record<string, string> = {
  roads: "build",
  water: "water_drop",
  electricity: "bolt",
  sanitation: "delete",
  drainage: "water",
  transit: "directions_bus",
  health: "health_and_safety",
};

function getDepartmentIcon(name: string): string {
  const lower = name.toLowerCase();
  for (const [key, icon] of Object.entries(DEPARTMENT_ICON_MAP)) {
    if (lower.includes(key)) return icon;
  }
  return "corporate_fare";
}

export function DepartmentListPage() {
  const navigate = useNavigate();
  const { data: departmentsData, isLoading, isError, refetch } = useDepartments();
  const createDepartmentMutation = useCreateDepartment();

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

  const departments: Department[] = useMemo(() => {
    if (!departmentsData) return [];
    const items = Array.isArray(departmentsData)
      ? departmentsData
      : (departmentsData as any).data ?? [];
    return items;
  }, [departmentsData]);

  const filteredDepartments = useMemo(() => {
    return departments.filter((dept: Department) => {
      const name = dept.departmentName || dept.name || "";
      const code = dept.code || `DEPT-${dept.departmentId || dept.id || ""}`;
      const head = (dept as any).headName || dept.head || "Nodal Officer";
      const status = dept.status || "Active";
      const workload = (dept as any).workload || "Normal";

      const matchesSearch =
        name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        head.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "ALL" || status === statusFilter;
      const matchesWorkload = workloadFilter === "ALL" || workload === workloadFilter;
      return matchesSearch && matchesStatus && matchesWorkload;
    });
  }, [departments, searchQuery, statusFilter, workloadFilter]);

  const handleCreateDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) {
      toast.error("Please provide a department name.");
      return;
    }
    createDepartmentMutation.mutate(
      {
        departmentName: newDeptName.trim(),
        description: newDeptDesc.trim() || undefined,
        code: newDeptCode.trim() || undefined,
        head: newDeptHead.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success(`Department ${newDeptName} created successfully!`);
          setIsAddModalOpen(false);
          setNewDeptName("");
          setNewDeptCode("");
          setNewDeptHead("");
          setNewDeptDesc("");
        },
        onError: (err: any) => {
          toast.error(err?.response?.data?.error?.message || "Failed to create department.");
        },
      }
    );
  };

  const totalDepartments = departments.length;
  const activeDepartments = departments.filter((d) => (d.status ?? "Active") === "Active").length;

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
              {totalDepartments} ACTIVE DEPARTMENTS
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
          <p className="text-3xl font-black text-on-surface">{totalDepartments}</p>
          <p className="text-[11px] text-emerald-400 font-bold">{activeDepartments} Operational</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">OPERATIONAL STATUS</span>
            <span className="material-symbols-outlined text-indigo-500 text-[20px]">badge</span>
          </div>
          <p className="text-3xl font-black text-on-surface">{activeDepartments > 0 ? "100%" : "0%"}</p>
          <p className="text-[11px] text-on-surface-variant font-medium">Live Services Active</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">DEPT JURISDICTIONS</span>
            <span className="material-symbols-outlined text-amber-500 text-[20px]">location_city</span>
          </div>
          <p className="text-3xl font-black text-amber-500">{totalDepartments}</p>
          <p className="text-[11px] text-on-surface-variant font-medium">Municipal Divisions</p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="text-[10px] font-black uppercase tracking-wider">GOVERNANCE LEVEL</span>
            <span className="material-symbols-outlined text-emerald-500 text-[20px]">verified</span>
          </div>
          <p className="text-3xl font-black text-emerald-400">Tier-1</p>
          <p className="text-[11px] text-emerald-400 font-bold">City Municipal Board</p>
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
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-xs font-bold text-on-surface-variant">Loading municipal departments...</p>
        </div>
      ) : isError ? (
        <div className="py-16 text-center space-y-3 bg-surface rounded-3xl border border-outline-variant/60">
          <p className="text-sm font-bold text-red-500">Failed to load department registry.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : filteredDepartments.length === 0 ? (
        <div className="py-16 text-center space-y-3 bg-surface rounded-3xl border border-dashed border-outline-variant/60">
          <span className="material-symbols-outlined text-4xl text-on-surface-variant/50">corporate_fare</span>
          <p className="text-sm font-bold text-on-surface">No matching departments found</p>
          <p className="text-xs text-on-surface-variant font-medium">Try adjusting your search query or status filter.</p>
        </div>
      ) : viewMode === "card" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDepartments.map((dept) => {
            const deptId = dept.departmentId || dept.id || 1;
            const deptName = dept.departmentName || dept.name || "Department";
            const code = dept.code || `DEPT-${deptId}`;
            const desc = dept.description || "Municipal division managing civic infrastructure and public service delivery.";
            const head = dept.head || (dept as any).headName || "Nodal Officer";
            const icon = getDepartmentIcon(deptName);
            const status = dept.status || "Active";
            const isActive = status === "Active";

            return (
              <div
                key={deptId}
                className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm flex flex-col justify-between hover:border-blue-500/50 hover:shadow-lg transition-all space-y-5 group"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200/60 shadow-sm group-hover:scale-105 transition-transform">
                      <span className="material-symbols-outlined text-[24px]">{icon}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                        isActive ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" : "bg-slate-500/10 text-slate-400 border border-slate-500/30"
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${isActive ? "bg-emerald-500" : "bg-slate-400"}`} />
                      {status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-black text-on-surface leading-snug group-hover:text-primary transition-colors">
                      {deptName}
                    </h3>
                    <p className="text-[11px] font-mono text-blue-600 dark:text-blue-400 font-extrabold mt-0.5">{code}</p>
                    <p className="text-xs text-on-surface-variant font-medium mt-2 leading-relaxed line-clamp-2">
                      {desc}
                    </p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-outline-variant/30 text-xs font-semibold">
                    <div className="flex items-center justify-between">
                      <span className="text-on-surface-variant">Nodal Head</span>
                      <span className="font-bold text-on-surface truncate max-w-[160px]">{head}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-on-surface-variant">Contact</span>
                      <span className="font-bold text-on-surface truncate max-w-[160px]">{dept.contactNumber || dept.email || "Active Helpdesk"}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-outline-variant/30 flex items-center justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/departments/${deptId}`)}
                    className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl h-9 px-3 hover:bg-surface-container-low"
                  >
                    View Details &rarr;
                  </Button>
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
                  <th className="py-3.5 px-5">Contact</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30 font-semibold">
                {filteredDepartments.map((dept) => {
                  const deptId = dept.departmentId || dept.id || 1;
                  const deptName = dept.departmentName || dept.name || "Department";
                  const code = dept.code || `DEPT-${deptId}`;
                  const head = dept.head || (dept as any).headName || "Nodal Officer";
                  const icon = getDepartmentIcon(deptName);
                  const status = dept.status || "Active";
                  const isActive = status === "Active";

                  return (
                    <tr key={deptId} className="hover:bg-surface-container-low/60 transition-colors">
                      <td className="py-4 px-5 font-extrabold text-on-surface flex items-center gap-2.5">
                        <span className="material-symbols-outlined text-blue-600 text-[18px]">{icon}</span>
                        {deptName}
                      </td>
                      <td className="py-4 px-5 font-mono text-blue-600 dark:text-blue-400 font-bold">{code}</td>
                      <td className="py-4 px-5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${isActive ? "bg-emerald-500/10 text-emerald-400" : "bg-slate-500/10 text-slate-400"}`}>
                          {status}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-on-surface">{head}</td>
                      <td className="py-4 px-5 text-on-surface-variant">{dept.contactNumber || dept.email || "Active Helpdesk"}</td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => navigate(`/departments/${deptId}`)}
                          className="text-xs font-extrabold text-blue-600 hover:underline"
                        >
                          View &rarr;
                        </button>
                      </td>
                    </tr>
                  );
                })}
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
