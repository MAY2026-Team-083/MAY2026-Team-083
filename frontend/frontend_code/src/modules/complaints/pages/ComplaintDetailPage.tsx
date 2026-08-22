import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ROUTES } from "@/config/routes";
import { useComplaintByIdentifier } from "../hooks/useComplaintDetail";
import { ComplaintDetailView } from "../components/ComplaintDetailView";
import { mediaApi } from "../media.api";
import { Button } from "@/components/ui/Button";

export function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const identifier = id?.trim() ?? "";
  const { complaint, history } = useComplaintByIdentifier(identifier);

  const complaintId = complaint.data?.complaintId ?? 0;

  const media = useQuery({
    queryKey: ["complaints", "detail", identifier, "media", complaintId] as const,
    queryFn: () => mediaApi.listMediaForComplaint(complaintId),
    enabled: complaintId > 0,
  });

  const isLoading = complaint.isLoading || (complaintId > 0 && history.isLoading);

  const handleBack = () => {
    navigate(ROUTES.COMPLAINT_LIST);
  };

  if (complaintId === 0) {
    return (
      <main className="p-6 max-w-4xl mx-auto w-full text-center space-y-4">
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-12 flex flex-col items-center justify-center space-y-3">
          <span className="material-symbols-outlined text-[48px] text-error" aria-hidden="true">
            warning
          </span>
          <h1 className="text-title-lg font-bold text-on-surface">Invalid Complaint ID</h1>
          <p className="text-body-md text-on-surface-variant max-w-md">
            The complaint identifier provided in the URL is not valid.
          </p>
          <Button type="button" variant="primary" onClick={handleBack} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold">
            Back to Complaints
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full space-y-6">
      {/* Back Button Bar */}
      <div>
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 text-body-sm font-semibold text-primary hover:underline transition-colors"
          aria-label="Go back to complaint list"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          Back to Complaints
        </button>
      </div>

      {/* Main Detail View */}
      <ComplaintDetailView
        complaint={complaint.data}
        history={history.data}
        media={media.data}
        loading={isLoading}
      />
    </main>
  );
}
