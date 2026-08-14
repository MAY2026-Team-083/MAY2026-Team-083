import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useCreateComplaint } from "../hooks/useSubmitComplaint";
import { ComplaintForm } from "../components/ComplaintForm";
import type { CreateComplaintFormValues } from "../schemas";
import { uploadComplaintMedia } from "../api";
import { toast } from "sonner";

export function SubmitComplaintPage() {
  const navigate = useNavigate();
  const createComplaintMutation = useCreateComplaint();
  const [isUploading, setIsUploading] = useState(false);

  const handleSubmit = (values: CreateComplaintFormValues, files: File[]) => {
    setIsUploading(true);
    createComplaintMutation.mutate(values, {
      onSuccess: async (response) => {
        const newComplaintId = response.complaintId;
        let uploadFailed = false;

        if (files && files.length > 0) {
          for (const file of files) {
            try {
              const formData = new FormData();
              formData.append("file", file);
              const mediaType = file.type.startsWith("video/") ? "VIDEO" : "IMAGE";
              formData.append("mediaType", mediaType);
              await uploadComplaintMedia(newComplaintId, formData);
            } catch (uploadError) {
              console.error(`Failed to upload file ${file.name}:`, uploadError);
              uploadFailed = true;
            }
          }

          if (uploadFailed) {
            toast.error("Complaint created, but some evidence files failed to upload.");
          } else {
            toast.success("Complaint and evidence submitted successfully!");
          }
        } else {
          toast.success("Complaint submitted successfully!");
        }

        setIsUploading(false);
        navigate(ROUTES.COMPLAINT_DETAIL.replace(":id", newComplaintId.toString()));
      },
      onError: (error) => {
        console.error("Failed to submit complaint:", error);
        setIsUploading(false);
      },
    });
  };

  const handleCancel = () => {
    navigate(ROUTES.COMPLAINT_LIST);
  };

  const isSubmitting = createComplaintMutation.isPending || (createComplaintMutation as any).isLoading || isUploading;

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
