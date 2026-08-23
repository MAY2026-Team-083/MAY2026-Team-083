import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ROUTES } from "@/config/routes";
import { useCreateComplaint } from "../hooks/useSubmitComplaint";
import { ComplaintForm } from "../components/ComplaintForm";
import { uploadComplaintMedia } from "../api";
import type { CreateComplaintFormValues } from "../schemas";

function mediaTypeForFile(file: File): string {
  if (file.type.startsWith("image/")) return "IMAGE";
  if (file.type.startsWith("video/")) return "VIDEO";
  return "DOCUMENT";
}

export function SubmitComplaintPage() {
  const navigate = useNavigate();
  const createComplaintMutation = useCreateComplaint();
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number[]>([]);

  const handleSubmit = (values: CreateComplaintFormValues, files: File[]) => {
    createComplaintMutation.mutate(values, {
      onSuccess: async (response) => {
        const newComplaintId = response.complaintId;

        if (files && files.length > 0) {
          setUploadingMedia(true);
          setUploadProgress(files.map(() => 0));

          const results = await Promise.allSettled(
            files.map((file, index) => {
              const formData = new FormData();
              formData.append("file", file);
              formData.append("mediaType", mediaTypeForFile(file));
              return uploadComplaintMedia(newComplaintId, formData, (percent) => {
                setUploadProgress((prev) => {
                  const next = [...prev];
                  next[index] = percent;
                  return next;
                });
              });
            }),
          );
          setUploadingMedia(false);

          const failedCount = results.filter((r) => r.status === "rejected").length;
          if (failedCount > 0) {
            toast.error("Complaint created, but some evidence files failed to upload.");
          } else {
            toast.success("Complaint and evidence submitted successfully!");
          }
        } else {
          toast.success("Complaint submitted successfully!");
        }

        navigate(ROUTES.COMPLAINT_DETAIL.replace(":id", newComplaintId.toString()));
      },
      onError: (error) => {
        console.error("Failed to submit complaint:", error);
      },
    });
  };

  const handleCancel = () => {
    navigate(ROUTES.COMPLAINT_LIST);
  };

  const isSubmitting =
    createComplaintMutation.isPending || (createComplaintMutation as any).isLoading || uploadingMedia;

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
          uploadingMedia={uploadingMedia}
          uploadProgress={uploadProgress}
        />
      </section>
    </main>
  );
}
