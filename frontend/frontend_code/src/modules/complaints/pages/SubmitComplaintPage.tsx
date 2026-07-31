import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useCreateComplaint } from "../hooks/useSubmitComplaint";
import { ComplaintForm } from "../components/ComplaintForm";
import type { CreateComplaintFormValues } from "../schemas";

export function SubmitComplaintPage() {
  const navigate = useNavigate();
  const createComplaintMutation = useCreateComplaint();

  const handleSubmit = (values: CreateComplaintFormValues) => {
    createComplaintMutation.mutate(values, {
      onSuccess: (response) => {
        const newComplaintId = response.complaintId.toString();
        navigate(ROUTES.COMPLAINT_DETAIL.replace(":id", newComplaintId));
      },
      onError: (error) => {
        console.error("Failed to submit complaint:", error);
      },
    });
  };

  const handleCancel = () => {
    navigate(ROUTES.COMPLAINT_LIST);
  };

  const isSubmitting = createComplaintMutation.isPending || (createComplaintMutation as any).isLoading;

  return (
    <main className="space-y-6 max-w-4xl mx-auto w-full pb-10">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
          Submit Grievance
        </h1>
        <p className="text-body-md text-on-surface-variant mt-1">
          Your contribution helps us build a better city. Please provide accurate details for faster resolution.
        </p>
      </div>

      {/* Form Wizard Section */}
      <section aria-label="Complaint Submission Wizard">
        <ComplaintForm
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          loading={isSubmitting}
        />
      </section>
    </main>
  );
}
