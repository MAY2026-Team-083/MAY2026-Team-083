import { useParams, useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useComplaintDetail } from "../hooks/useComplaintDetail";
import { ComplaintDetailView } from "../components/ComplaintDetailView";

/**
 * Pure orchestration page for the Complaint Detail view.
 * Responsible for reading route params, passing them to the data layer,
 * and wiring the results into the presentation component.
 */
export function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Convert URL param to a valid number. If invalid, it defaults to 0,
  // which safely disables the useComplaintDetail queries.
  const complaintId = parseInt(id ?? "", 10) || 0;

  // ─── Data Fetching ────────────────────────────────────────────────────────
  // Delegated entirely to the custom hook
  const { complaint, history } = useComplaintDetail(complaintId);

  // Derive loading state: if either critical query is fetching for the first time
  const isLoading = complaint.isLoading || history.isLoading;

  // ─── Handlers ─────────────────────────────────────────────────────────────
  const handleBack = () => {
    navigate(ROUTES.COMPLAINT_LIST);
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  // Handle explicitly invalid ID format immediately
  if (complaintId === 0) {
    return (
      <main className="p-4 md:p-6 lg:p-8 max-w-5xl mx-auto w-full">
        <div className="bg-surface rounded-lg border border-outline-variant p-12 text-center flex flex-col items-center justify-center">
          <span
            className="material-symbols-outlined text-5xl text-error mb-4 opacity-80"
            aria-hidden="true"
          >
            warning
          </span>
          <h1 className="text-title-lg font-bold text-on-surface">Invalid Complaint ID</h1>
          <p className="text-body-md text-on-surface-variant mt-2 mb-6">
            The complaint identifier provided in the URL is not valid.
          </p>
          <button
            type="button"
            onClick={handleBack}
            className="px-6 py-2 bg-primary text-on-primary font-medium text-label-md rounded-md hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          >
            Back to Complaints
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="p-4 md:p-6 lg:p-8 space-y-6 max-w-5xl mx-auto w-full">
      {/* Page Header */}
      <header className="flex items-center gap-4 border-b border-outline-variant pb-4 mb-6">
        <button
          type="button"
          onClick={handleBack}
          className="p-2 text-on-surface-variant hover:text-primary hover:bg-surface-container-lowest rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary flex items-center justify-center -ml-2"
          aria-label="Go back to complaint list"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            arrow_back
          </span>
        </button>
        <div>
          <h1 className="text-display-sm font-bold text-on-surface">Complaint Details</h1>
        </div>
      </header>

      {/* Data View Section */}
      <section aria-label="Complaint Details">
        <ComplaintDetailView
          complaint={complaint.data?.data}
          history={history.data?.data}
          loading={isLoading}
          // Note: Location and Attachments are omitted here because they are 
          // not fetched by useComplaintDetail in the current architecture.
        />
      </section>
    </main>
  );
}
