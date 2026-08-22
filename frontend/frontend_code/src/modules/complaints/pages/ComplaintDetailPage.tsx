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

  const rawIdentifier = id ? decodeURIComponent(id.trim()) : "";
  const isValidFormat =
    Boolean(rawIdentifier) &&
    (/^\d+$/.test(rawIdentifier) ||
      /^CS-\d{4}-\d+$/i.test(rawIdentifier) ||
      /^[A-Za-z0-9\-_]+$/.test(rawIdentifier));

  const { complaint, history } = useComplaintByIdentifier(rawIdentifier);

  const complaintId = complaint.data?.complaintId ?? 0;

  const media = useQuery({
    queryKey: ["complaints", "detail", rawIdentifier, "media", complaintId] as const,
    queryFn: () => mediaApi.listMediaForComplaint(complaintId),
    enabled: complaintId > 0,
  });

  const handleBack = () => {
    navigate(ROUTES.COMPLAINT_LIST);
  };

  // 1. Invalid Identifier Format Check
  if (!isValidFormat) {
    return (
      <main className="p-6 max-w-4xl mx-auto w-full text-center space-y-4 font-sans text-on-surface">
        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-12 flex flex-col items-center justify-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950 text-red-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-[36px]">warning</span>
          </div>
          <h1 className="text-title-lg font-black text-on-surface">Invalid Complaint ID</h1>
          <p className="text-body-md text-on-surface-variant max-w-md">
            The complaint identifier provided in the URL is not valid.
          </p>
          <Button type="button" variant="primary" onClick={handleBack} className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl px-6">
            Back to Complaints
          </Button>
        </div>
      </main>
    );
  }

  // 2. Loading State (Show spinner/skeleton view while initial complaint fetch is active)
  if (complaint.isLoading) {
    return (
      <main className="w-full space-y-6 font-sans">
        <div>
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 text-body-sm font-semibold text-primary hover:underline transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Back to Complaints
          </button>
        </div>
        <ComplaintDetailView complaint={undefined} history={undefined} media={undefined} loading={true} />
      </main>
    );
  }

  // 3. Error Handling (Truthful 404 / 403 / 500 Network error states)
  if (complaint.isError) {
    const errorStatus = (complaint.error as any)?.response?.status;

    if (errorStatus === 404) {
      return (
        <main className="p-6 max-w-4xl mx-auto w-full text-center space-y-4 font-sans text-on-surface">
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-12 flex flex-col items-center justify-center space-y-4 shadow-sm">
            <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[36px]">search_off</span>
            </div>
            <h1 className="text-title-lg font-black text-on-surface">Complaint Not Found</h1>
            <p className="text-body-md text-on-surface-variant max-w-md">
              The complaint you are looking for ({rawIdentifier}) does not exist or may have been removed.
            </p>
            <Button type="button" variant="primary" onClick={handleBack} className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl px-6">
              Back to Complaints
            </Button>
          </div>
        </main>
      );
    }

    if (errorStatus === 403) {
      return (
        <main className="p-6 max-w-4xl mx-auto w-full text-center space-y-4 font-sans text-on-surface">
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-12 flex flex-col items-center justify-center space-y-4 shadow-sm">
            <div className="w-16 h-16 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[36px]">lock</span>
            </div>
            <h1 className="text-title-lg font-black text-on-surface">Unauthorized Access</h1>
            <p className="text-body-md text-on-surface-variant max-w-md">
              You do not have permission to view complaint {rawIdentifier}.
            </p>
            <Button type="button" variant="primary" onClick={handleBack} className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl px-6">
              Back to Complaints
            </Button>
          </div>
        </main>
      );
    }

    return (
      <main className="p-6 max-w-4xl mx-auto w-full text-center space-y-4 font-sans text-on-surface">
        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-12 flex flex-col items-center justify-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950 text-red-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-[36px]">error</span>
          </div>
          <h1 className="text-title-lg font-black text-on-surface">Unable to Load Complaint</h1>
          <p className="text-body-md text-on-surface-variant max-w-md">
            There was a network or server issue retrieving complaint details. Please try again.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Button type="button" variant="outline" onClick={() => complaint.refetch()} className="border-outline-variant/60 font-bold rounded-xl px-5">
              Retry
            </Button>
            <Button type="button" variant="primary" onClick={handleBack} className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl px-6">
              Back to Complaints
            </Button>
          </div>
        </div>
      </main>
    );
  }

  // 4. Fallback if data is missing
  if (!complaint.data) {
    return (
      <main className="p-6 max-w-4xl mx-auto w-full text-center space-y-4 font-sans text-on-surface">
        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-12 flex flex-col items-center justify-center space-y-4 shadow-sm">
          <span className="material-symbols-outlined text-[48px] text-amber-600">search_off</span>
          <h1 className="text-title-lg font-black text-on-surface">Complaint Not Found</h1>
          <p className="text-body-md text-on-surface-variant max-w-md">
            No complaint data returned for identifier {rawIdentifier}.
          </p>
          <Button type="button" variant="primary" onClick={handleBack} className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl px-6">
            Back to Complaints
          </Button>
        </div>
      </main>
    );
  }

  // 5. Success State
  return (
    <main className="w-full space-y-6">
      <div>
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 text-body-sm font-semibold text-primary hover:underline transition-colors"
          aria-label="Go back to complaint list"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back to Complaints
        </button>
      </div>

      <ComplaintDetailView
        complaint={complaint.data}
        history={history.data}
        media={media.data}
        loading={history.isLoading}
      />
    </main>
  );
}
