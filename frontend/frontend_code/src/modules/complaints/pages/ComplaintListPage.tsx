import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useComplaints } from "../hooks/useComplaints";
import { ComplaintFilters } from "../components/ComplaintFilters";
import { ComplaintListTable } from "../components/ComplaintListTable";
import type { ComplaintFilter } from "../types";

/**
 * Pure orchestration page for the Complaint List.
 * Responsible for maintaining filter state, routing, and passing data
 * between the React Query layer and presentation components.
 */
export function ComplaintListPage() {
  const navigate = useNavigate();
  
  // ─── State Management ─────────────────────────────────────────────────────
  // The page owns the UI state. API logic is safely encapsulated in useComplaints.
  const [filters, setFilters] = useState<ComplaintFilter>({
    page: 1,
    pageSize: 20,
  });

  // ─── Data Fetching ────────────────────────────────────────────────────────
  const { data, isLoading } = useComplaints(filters);
  const complaints = data?.data ?? [];
  const meta = data?.meta;

  // ─── Handlers ─────────────────────────────────────────────────────────────
  const handleResetFilters = () => {
    setFilters({ page: 1, pageSize: 20 });
  };

  const handleViewDetails = (complaintId: number) => {
    // Replaces the dynamic ':id' segment with the actual numeric ID
    const route = ROUTES.COMPLAINT_DETAIL.replace(":id", complaintId.toString());
    navigate(route);
  };

  const handleCreateComplaint = () => {
    navigate(ROUTES.SUBMIT_COMPLAINT);
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <main className="p-4 md:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-display-sm font-bold text-on-surface">Complaints</h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            Manage, track, and resolve citizen complaints across all wards.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateComplaint}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-on-primary font-medium text-label-md rounded-md hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          aria-label="Submit a new complaint"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add
          </span>
          New Complaint
        </button>
      </header>

      {/* Filter Section */}
      <section aria-label="Complaint Filters">
        <ComplaintFilters 
          value={filters} 
          onChange={setFilters} 
          onReset={handleResetFilters} 
        />
      </section>

      {/* Data Table Section */}
      <section aria-label="Complaints List">
        <ComplaintListTable
          complaints={complaints}
          loading={isLoading}
          onView={handleViewDetails}
          onRowClick={(complaint) => handleViewDetails(complaint.complaintId)}
        />
      </section>

      {/* Pagination Controls */}
      {meta && meta.totalPages > 1 && (
        <section 
          aria-label="Pagination" 
          className="flex flex-col sm:flex-row justify-between items-center bg-surface p-4 rounded-lg border border-outline-variant gap-4"
        >
          <span className="text-body-sm text-on-surface-variant">
            Showing page <span className="font-semibold text-on-surface">{meta.page}</span> of{" "}
            <span className="font-semibold text-on-surface">{meta.totalPages}</span>
            {" "}({meta.totalItems} total complaints)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
              disabled={meta.page <= 1 || isLoading}
              className="px-4 py-2 border border-outline text-label-md font-medium text-on-surface rounded-md hover:bg-surface-container-low transition-colors disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-primary"
              aria-label="Go to previous page"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
              disabled={meta.page >= meta.totalPages || isLoading}
              className="px-4 py-2 border border-outline text-label-md font-medium text-on-surface rounded-md hover:bg-surface-container-low transition-colors disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-primary"
              aria-label="Go to next page"
            >
              Next
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
