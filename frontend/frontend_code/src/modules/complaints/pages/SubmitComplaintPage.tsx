import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useCreateComplaint } from "../hooks/useSubmitComplaint";
import { ComplaintForm } from "../components/ComplaintForm";
import type { CreateComplaintFormValues } from "../schemas";

/**
 * Pure orchestration page for submitting a new complaint.
 * Responsible for wiring the presentation form component to the React Query mutation
 * and handling routing upon success or cancellation.
 */
export function SubmitComplaintPage() {
  const navigate = useNavigate();
  const createComplaintMutation = useCreateComplaint();

  // ─── Handlers ─────────────────────────────────────────────────────────────
  const handleSubmit = (values: CreateComplaintFormValues) => {
    createComplaintMutation.mutate(values, {
      onSuccess: (response) => {
        // The API returns an ApiResponse<ComplaintDetail> wrapping the entity.
        const newComplaintId = response.data.complaintId.toString();
        // Route exactly to the newly created detail view
        navigate(ROUTES.COMPLAINT_DETAIL.replace(":id", newComplaintId));
      },
      onError: (error) => {
        // In a production app, global toast notifications or error boundaries
        // typically intercept this. We log it securely for fallback debugging.
        console.error("Failed to submit complaint:", error);
      },
    });
  };

  const handleCancel = () => {
    // Return to the list view without submitting
    navigate(ROUTES.COMPLAINT_LIST);
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  // Note: Mutation loading state is natively handled by React Query v5's `isPending`.
  // If this project uses React Query v4, you may need to use `isLoading` instead.
  // Using `isPending` here as it is the modern standard.
  const isSubmitting = createComplaintMutation.isPending || (createComplaintMutation as any).isLoading;

  return (
    <main className="p-4 md:p-6 lg:p-8 space-y-6 max-w-4xl mx-auto w-full">
      {/* Page Header */}
      <header className="flex items-center gap-4 border-b border-outline-variant pb-4 mb-6">
        <button
          type="button"
          onClick={handleCancel}
          disabled={isSubmitting}
          className="p-2 text-on-surface-variant hover:text-primary hover:bg-surface-container-lowest rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary flex items-center justify-center -ml-2 disabled:opacity-50 disabled:pointer-events-none"
          aria-label="Go back to complaint list"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            arrow_back
          </span>
        </button>
        <div>
          <h1 className="text-display-sm font-bold text-on-surface">Submit Complaint</h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            Provide details about the issue to notify the appropriate department.
          </p>
        </div>
      </header>

      {/* Form Section */}
      <section aria-label="Complaint Submission Form">
        <ComplaintForm
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          loading={isSubmitting}
        />
      </section>
    </main>
  );
}
