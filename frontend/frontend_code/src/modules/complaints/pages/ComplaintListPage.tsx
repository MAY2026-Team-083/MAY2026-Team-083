import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { UserRole } from "@/types/enums";
import { ROUTES } from "@/config/routes";
import { useRecentComplaints } from "../hooks/useComplaints";
import { ComplaintFilters } from "../components/ComplaintFilters";
import { ComplaintListTable } from "../components/ComplaintListTable";
import { OfficerComplaintListPage } from "./OfficerComplaintListPage";
import type { ComplaintFilterParams } from "../types";
import { Button } from "@/components/ui/Button";

export function ComplaintListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // If user is a Department Officer or Analyst, render the Officer Complaint Portal
  if (user?.role === UserRole.DEPARTMENT_OFFICER || user?.role === UserRole.GOVERNMENT_ANALYST) {
    return <OfficerComplaintListPage />;
  }

  const [filters, setFilters] = useState<ComplaintFilterParams>({
    page: 1,
    pageSize: 10,
  });

  const { data, isLoading } = useRecentComplaints(filters);
  const complaints = data?.data ?? [];
  const meta = data?.meta;

  const handleResetFilters = () => {
    setFilters({ page: 1, pageSize: 10 });
  };

  const handleViewDetails = (complaintId: number) => {
    const route = ROUTES.COMPLAINT_DETAIL.replace(":id", complaintId.toString());
    navigate(route);
  };

  const handleCreateComplaint = () => {
    navigate(ROUTES.SUBMIT_COMPLAINT);
  };

  return (
    <main className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Municipal Complaints
          </h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            Manage, track, and review civic grievances across all municipal wards.
          </p>
        </div>
        <Button
          type="button"
          variant="primary"
          size="lg"
          onClick={handleCreateComplaint}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md h-11 px-6 rounded-xl flex items-center justify-center gap-2 shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add_circle
          </span>
          Submit Complaint
        </Button>
      </div>

      {/* Filters Section */}
      <section aria-label="Complaint Filters">
        <ComplaintFilters
          value={filters}
          onChange={setFilters}
          onReset={handleResetFilters}
        />
      </section>

      {/* Table Section */}
      <section aria-label="Complaints List">
        <ComplaintListTable
          complaints={complaints}
          loading={isLoading}
          onView={handleViewDetails}
          onRowClick={(c) => handleViewDetails(c.complaintId)}
        />
      </section>

      {/* Pagination Controls */}
      {meta && meta.totalPages > 1 && (
        <section
          aria-label="Pagination"
          className="flex flex-col sm:flex-row justify-between items-center bg-surface p-4 rounded-2xl border border-outline-variant/50 gap-4 shadow-sm"
        >
          <span className="text-body-sm text-on-surface-variant">
            Showing page <span className="font-bold text-on-surface">{meta.page}</span> of{" "}
            <span className="font-bold text-on-surface">{meta.totalPages}</span>
            {" "}({meta.totalItems} total complaints)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
              disabled={meta.page <= 1 || isLoading}
              className="px-4 py-2 border border-outline-variant/60 text-body-sm font-semibold text-on-surface rounded-lg hover:bg-surface-container-low transition-colors disabled:opacity-50 disabled:pointer-events-none"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
              disabled={meta.page >= meta.totalPages || isLoading}
              className="px-4 py-2 border border-outline-variant/60 text-body-sm font-semibold text-on-surface rounded-lg hover:bg-surface-container-low transition-colors disabled:opacity-50 disabled:pointer-events-none"
            >
              Next
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
