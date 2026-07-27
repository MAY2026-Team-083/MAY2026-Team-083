import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useRecentComplaints } from "../hooks/useComplaints";
import { ComplaintStatus, Priority } from "@/types/enums";
import { Button } from "@/components/ui/Button";

interface OfficerFilterState {
  search: string;
  status?: string;
  priority?: string;
  category?: string;
  department?: string;
  dateRange?: string;
}

const OFFICER_MOCK_COMPLAINTS = [
  { id: 1, docket: "CS-2026-000501", citizen: "Rahul Singh", category: "Roads", priority: Priority.HIGH, department: "BBMP Roads", status: ComplaintStatus.IN_PROGRESS, submitted: "Jul 10", isOverdue: false },
  { id: 2, docket: "CS-2026-000498", citizen: "Meera Nair", category: "Water Supply", priority: Priority.CRITICAL, department: "BWSSB", status: ComplaintStatus.SUBMITTED, submitted: "Jul 9", isOverdue: true },
  { id: 3, docket: "CS-2026-000495", citizen: "Suresh Kumar", category: "Electricity", priority: Priority.MEDIUM, department: "BESCOM", status: ComplaintStatus.ASSIGNED, submitted: "Jul 8", isOverdue: false },
  { id: 4, docket: "CS-2026-000490", citizen: "Anita Rao", category: "Sanitation", priority: Priority.LOW, department: "BBMP Sanitation", status: ComplaintStatus.CLOSED, submitted: "Jul 6", isOverdue: false },
  { id: 5, docket: "CS-2026-000488", citizen: "Vikram Seth", category: "Street Lighting", priority: Priority.HIGH, department: "BESCOM", status: ComplaintStatus.IN_PROGRESS, submitted: "Jul 5", isOverdue: false },
  { id: 6, docket: "CS-2026-000485", citizen: "Priya Das", category: "Waste Management", priority: Priority.MEDIUM, department: "BBMP Sanitation", status: ComplaintStatus.RESOLVED, submitted: "Jul 4", isOverdue: false },
  { id: 7, docket: "CS-2026-000482", citizen: "Amit Shah", category: "Public Parks", priority: Priority.LOW, department: "BBMP Horticulture", status: ComplaintStatus.CLOSED, submitted: "Jul 3", isOverdue: false },
  { id: 8, docket: "CS-2026-000479", citizen: "Kavita Roy", category: "Drainage", priority: Priority.CRITICAL, department: "BWSSB", status: ComplaintStatus.SUBMITTED, submitted: "Jul 2", isOverdue: true },
];

export function OfficerComplaintListPage() {
  const navigate = useNavigate();
  const complaintsQuery = useRecentComplaints({ limit: 10 });

  const [filters, setFilters] = useState<OfficerFilterState>({
    search: "",
    status: "IN_PROGRESS",
    priority: "HIGH",
  });

  const handleExport = () => {
    // TODO: Connect PDF export endpoint.
    alert("Exporting complaints data...");
  };

  const handleActionClick = (complaintId: number, status: string) => {
    if (status === ComplaintStatus.SUBMITTED) {
      navigate(`/complaints/${complaintId}/review`);
    } else {
      navigate(`/complaints/${complaintId}`);
    }
  };

  return (
    <div className="space-y-6 pb-12 relative">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            All Complaints
          </h1>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-label-sm font-bold">
            1,247 total
          </span>
        </div>

        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={handleExport}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold h-11 px-6 rounded-xl shadow-md flex items-center gap-2 shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            download
          </span>
          Export
        </Button>
      </div>

      {/* ── Filter Bar Card ─────────────────────────────────────────────── */}
      <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[240px]">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px] pointer-events-none" aria-hidden="true">
              search
            </span>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search by ID, citizen name, description..."
              className="w-full pl-9 pr-3 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Status Dropdown */}
          <select
            value={filters.status ?? ""}
            onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
            className="px-3 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Status &nu;</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>

          {/* Priority Dropdown */}
          <select
            value={filters.priority ?? ""}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value || undefined })}
            className="px-3 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Priority &nu;</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>

          {/* Category Dropdown */}
          <select
            value={filters.category ?? ""}
            onChange={(e) => setFilters({ ...filters, category: e.target.value || undefined })}
            className="px-3 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Category &nu;</option>
            <option value="Roads">Roads &amp; Footpaths</option>
            <option value="Water Supply">Water Supply</option>
            <option value="Electricity">Electricity</option>
            <option value="Sanitation">Sanitation</option>
          </select>

          {/* Department Dropdown */}
          <select
            value={filters.department ?? ""}
            onChange={(e) => setFilters({ ...filters, department: e.target.value || undefined })}
            className="px-3 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="">Department &nu;</option>
            <option value="BBMP Roads">BBMP Roads</option>
            <option value="BWSSB">BWSSB</option>
            <option value="BESCOM">BESCOM</option>
            <option value="BBMP Sanitation">BBMP Sanitation</option>
          </select>

          {/* Date Range Picker */}
          <button
            type="button"
            className="px-3 py-2 text-body-sm bg-surface-container-lowest border border-outline-variant/60 rounded-xl text-on-surface flex items-center gap-1.5 hover:bg-surface-container-low"
          >
            Date Range
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant">
              calendar_today
            </span>
          </button>
        </div>

        {/* Active Filter Chips */}
        <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/30 text-xs">
          <span className="font-bold text-on-surface-variant uppercase tracking-wider text-[10px]">
            ACTIVE FILTERS:
          </span>
          {filters.status && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold">
              Status: {filters.status}
              <button type="button" onClick={() => setFilters({ ...filters, status: undefined })} className="hover:text-blue-950">
                &times;
              </button>
            </span>
          )}
          {filters.priority && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold">
              Priority: {filters.priority}
              <button type="button" onClick={() => setFilters({ ...filters, priority: undefined })} className="hover:text-blue-950">
                &times;
              </button>
            </span>
          )}
          <button
            type="button"
            onClick={() => setFilters({ search: "" })}
            className="text-primary font-bold hover:underline ml-2"
          >
            Clear All
          </button>
        </div>
      </div>

      {/* ── Complaints Table Card ────────────────────────────────────────── */}
      <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-body-sm text-on-surface border-collapse">
            <thead className="bg-slate-100/70 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/40">
              <tr>
                <th scope="col" className="px-6 py-3.5">COMPLAINT ID</th>
                <th scope="col" className="px-6 py-3.5">CITIZEN</th>
                <th scope="col" className="px-6 py-3.5">CATEGORY</th>
                <th scope="col" className="px-6 py-3.5">PRIORITY</th>
                <th scope="col" className="px-6 py-3.5">DEPARTMENT</th>
                <th scope="col" className="px-6 py-3.5">STATUS</th>
                <th scope="col" className="px-6 py-3.5">SUBMITTED</th>
                <th scope="col" className="px-6 py-3.5 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {OFFICER_MOCK_COMPLAINTS.map((c) => (
                <tr key={c.id} className="hover:bg-surface-container-low/60 transition-colors">
                  <td className="px-6 py-4 font-bold text-on-surface">
                    {c.docket}
                  </td>
                  <td className="px-6 py-4 font-medium text-on-surface">
                    {c.citizen}
                  </td>
                  <td className="px-6 py-4 text-on-surface-variant">
                    {c.category}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1 font-bold text-[11px] uppercase tracking-wide">
                      <span className={`w-2 h-2 rounded-full ${
                        c.priority === Priority.CRITICAL ? "bg-red-600" :
                        c.priority === Priority.HIGH ? "bg-orange-600" :
                        c.priority === Priority.MEDIUM ? "bg-amber-500" : "bg-emerald-600"
                      }`} />
                      {c.priority}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-on-surface-variant font-medium">
                    {c.department}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col items-start gap-0.5">
                      <span className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wide ${
                        c.status === ComplaintStatus.SUBMITTED ? "bg-amber-100 text-amber-900" :
                        c.status === ComplaintStatus.IN_PROGRESS ? "bg-blue-100 text-blue-800" :
                        c.status === ComplaintStatus.ASSIGNED ? "bg-violet-100 text-violet-800" :
                        c.status === ComplaintStatus.RESOLVED ? "bg-emerald-100 text-emerald-800" :
                        "bg-slate-100 text-slate-700"
                      }`}>
                        {c.status}
                      </span>
                      {c.isOverdue && (
                        <span className="text-[10px] font-extrabold text-red-600 flex items-center gap-0.5">
                          <span className="material-symbols-outlined text-[12px]">warning</span> Overdue
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-on-surface-variant/80">
                    {c.submitted}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {c.status === ComplaintStatus.SUBMITTED ? (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => handleActionClick(c.id, c.status)}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold h-8 px-4 rounded-lg"
                      >
                        Review
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleActionClick(c.id, c.status)}
                        className="border-outline-variant/60 text-primary font-bold h-8 px-4 rounded-lg hover:bg-blue-50"
                      >
                        View
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 bg-surface-container-low border-t border-outline-variant/30 flex items-center justify-between">
          <span className="text-body-sm text-on-surface-variant">
            Showing 1–8 of 1,247
          </span>

          <div className="flex items-center gap-1.5">
            <button type="button" className="w-8 h-8 rounded-lg border border-outline-variant/60 flex items-center justify-center text-on-surface-variant hover:bg-surface">
              &lsaquo;
            </button>
            <button type="button" className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold flex items-center justify-center">
              1
            </button>
            <button type="button" className="w-8 h-8 rounded-lg border border-outline-variant/60 flex items-center justify-center text-on-surface hover:bg-surface">
              2
            </button>
            <button type="button" className="w-8 h-8 rounded-lg border border-outline-variant/60 flex items-center justify-center text-on-surface hover:bg-surface">
              3
            </button>
            <span className="px-1 text-on-surface-variant">...</span>
            <button type="button" className="w-8 h-8 rounded-lg border border-outline-variant/60 flex items-center justify-center text-on-surface hover:bg-surface">
              156
            </button>
            <button type="button" className="w-8 h-8 rounded-lg border border-outline-variant/60 flex items-center justify-center text-on-surface-variant hover:bg-surface">
              &rsaquo;
            </button>
          </div>
        </div>
      </div>

      {/* Floating Action Button */}
      <button
        type="button"
        onClick={() => navigate(ROUTES.SUBMIT_COMPLAINT)}
        className="fixed bottom-8 right-8 w-12 h-12 rounded-full bg-blue-600 text-white shadow-xl flex items-center justify-center hover:bg-blue-700 transition-all z-20"
        aria-label="Create ticket"
      >
        <span className="material-symbols-outlined text-[24px]">add</span>
      </button>
    </div>
  );
}
