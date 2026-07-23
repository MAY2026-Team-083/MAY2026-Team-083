import type {
  ComplaintDetail,
  ComplaintTimelineEvent,
  ComplaintAttachment,
  ComplaintLocation,
} from "../types";
import { ComplaintStatusBadge } from "./ComplaintStatusBadge";

export interface ComplaintDetailViewProps {
  /** The main complaint data */
  complaint?: ComplaintDetail;
  /** The location data associated with the complaint */
  location?: ComplaintLocation;
  /** Chronological history of status changes */
  history?: ComplaintTimelineEvent[];
  /** Attached media files */
  attachments?: ComplaintAttachment[];
  /** Whether the component is currently fetching data */
  loading?: boolean;
  /** Callback fired when an attachment is clicked */
  onAttachmentClick?: (attachment: ComplaintAttachment) => void;
}

/** Formats an ISO date string into a readable format */
const formatDateTime = (dateString: string | null): string => {
  if (!dateString) return "-";
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(dateString));
  } catch {
    return dateString;
  }
};

/**
 * Pure presentation component for displaying all details of a single complaint.
 * Responsible for rendering metadata, location, timeline, and attachments.
 */
export function ComplaintDetailView({
  complaint,
  location,
  history,
  attachments,
  loading = false,
  onAttachmentClick,
}: ComplaintDetailViewProps) {
  // ─── Loading State ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div
        className="w-full bg-surface rounded-lg border border-outline-variant p-6 space-y-6"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-surface-variant rounded w-3/4"></div>
          <div className="h-4 bg-surface-variant rounded w-1/4"></div>
          <div className="h-24 bg-surface-variant rounded w-full"></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="h-10 bg-surface-variant rounded"></div>
            <div className="h-10 bg-surface-variant rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Empty State ──────────────────────────────────────────────────────────
  if (!complaint) {
    return (
      <div className="w-full bg-surface rounded-lg border border-outline-variant p-12 text-center flex flex-col items-center justify-center">
        <span
          className="material-symbols-outlined text-5xl text-outline mb-4 opacity-50"
          aria-hidden="true"
        >
          error_outline
        </span>
        <h2 className="text-title-md font-semibold text-on-surface">Complaint Not Found</h2>
        <p className="text-body-md text-on-surface-variant mt-2 max-w-md">
          The complaint you are looking for does not exist or you do not have permission to view it.
        </p>
      </div>
    );
  }

  // ─── Data View ────────────────────────────────────────────────────────────
  return (
    <article className="w-full bg-surface rounded-lg border border-outline-variant overflow-hidden">
      {/* Header Section */}
      <header className="p-6 border-b border-outline-variant bg-surface-container-lowest">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
          <h1 className="text-headline-sm font-bold text-on-surface break-words">
            {complaint.title}
          </h1>
          <ComplaintStatusBadge status={complaint.status} />
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-label-md text-on-surface-variant">
          <p>
            <span className="font-semibold text-on-surface">Docket:</span> {complaint.docketNumber}
          </p>
          <p>
            <span className="font-semibold text-on-surface">Submitted:</span>{" "}
            {formatDateTime(complaint.submissionDate)}
          </p>
          {complaint.resolutionDate && (
            <p>
              <span className="font-semibold text-on-surface">Resolved:</span>{" "}
              {formatDateTime(complaint.resolutionDate)}
            </p>
          )}
        </div>
      </header>

      {/* Body Section */}
      <div className="p-6 space-y-8">
        <section aria-labelledby="complaint-description">
          <h2 id="complaint-description" className="text-title-md font-semibold text-on-surface mb-2">
            Description
          </h2>
          <p className="text-body-md text-on-surface-variant whitespace-pre-wrap break-words bg-surface-container-lowest p-4 rounded-md border border-outline-variant">
            {complaint.description}
          </p>
        </section>

        {/* Metadata Grid */}
        <section aria-labelledby="complaint-metadata">
          <h2 id="complaint-metadata" className="text-title-md font-semibold text-on-surface mb-3">
            Metadata
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-surface-container-lowest p-3 rounded-md border border-outline-variant">
              <dt className="text-label-sm text-on-surface-variant uppercase tracking-wider mb-1">
                Category ID
              </dt>
              <dd className="text-body-md text-on-surface font-medium">
                {complaint.categoryId ?? "Uncategorized"}
              </dd>
            </div>
            <div className="bg-surface-container-lowest p-3 rounded-md border border-outline-variant">
              <dt className="text-label-sm text-on-surface-variant uppercase tracking-wider mb-1">
                Citizen ID
              </dt>
              <dd className="text-body-md text-on-surface font-medium">{complaint.citizenId}</dd>
            </div>
            {complaint.parentTicketNumber && (
              <div className="bg-surface-container-lowest p-3 rounded-md border border-outline-variant">
                <dt className="text-label-sm text-on-surface-variant uppercase tracking-wider mb-1">
                  Parent Ticket
                </dt>
                <dd className="text-body-md text-primary font-medium">
                  {complaint.parentTicketNumber}
                </dd>
              </div>
            )}
          </dl>
        </section>

        {/* Location Section */}
        {location && (
          <section aria-labelledby="complaint-location">
            <h2 id="complaint-location" className="text-title-md font-semibold text-on-surface mb-3">
              Location Details
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-surface-container-lowest p-3 rounded-md border border-outline-variant">
                <dt className="text-label-sm text-on-surface-variant uppercase tracking-wider mb-1">
                  Address
                </dt>
                <dd className="text-body-md text-on-surface font-medium">
                  {location.address || "No address provided"}
                </dd>
              </div>
              <div className="bg-surface-container-lowest p-3 rounded-md border border-outline-variant">
                <dt className="text-label-sm text-on-surface-variant uppercase tracking-wider mb-1">
                  Coordinates
                </dt>
                <dd className="text-body-md text-on-surface font-medium">
                  {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                </dd>
              </div>
              {(location.ward || location.district || location.landmark) && (
                <div className="bg-surface-container-lowest p-3 rounded-md border border-outline-variant sm:col-span-2">
                  <dt className="text-label-sm text-on-surface-variant uppercase tracking-wider mb-1">
                    Area Info
                  </dt>
                  <dd className="text-body-md text-on-surface font-medium">
                    {[
                      location.ward && `Ward: ${location.ward}`,
                      location.district && `District: ${location.district}`,
                      location.landmark && `Landmark: ${location.landmark}`,
                    ]
                      .filter(Boolean)
                      .join(" • ")}
                  </dd>
                </div>
              )}
            </dl>
          </section>
        )}

        {/* Attachments Section */}
        <section aria-labelledby="complaint-attachments">
          <h2 id="complaint-attachments" className="text-title-md font-semibold text-on-surface mb-3">
            Attachments
          </h2>
          {!attachments || attachments.length === 0 ? (
            <p className="text-body-sm text-on-surface-variant italic">No attachments provided.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {attachments.map((attachment) => (
                <button
                  key={attachment.mediaId}
                  type="button"
                  onClick={() => onAttachmentClick?.(attachment)}
                  className="flex flex-col items-center justify-center p-4 bg-surface-container-lowest rounded-md border border-outline-variant hover:border-primary hover:bg-surface-container-low transition-colors focus:outline-none focus:ring-2 focus:ring-primary text-left"
                  aria-label={`View ${attachment.mediaType.toLowerCase()} attachment uploaded on ${formatDateTime(
                    attachment.uploadedAt,
                  )}`}
                >
                  <span
                    className="material-symbols-outlined text-4xl text-primary mb-2"
                    aria-hidden="true"
                  >
                    {attachment.mediaType === "VIDEO" ? "movie" : "image"}
                  </span>
                  <span className="text-label-sm text-on-surface font-medium truncate w-full text-center">
                    {attachment.mediaType}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Timeline / History Section */}
        <section aria-labelledby="complaint-timeline">
          <h2 id="complaint-timeline" className="text-title-md font-semibold text-on-surface mb-4">
            Status History
          </h2>
          {!history || history.length === 0 ? (
            <p className="text-body-sm text-on-surface-variant italic">No history available.</p>
          ) : (
            <div className="space-y-6 border-l-2 border-outline-variant ml-3 pl-6 relative">
              {history.map((event, index) => (
                <div key={event.historyId} className="relative">
                  {/* Timeline Dot */}
                  <div
                    className="absolute -left-[31px] top-1 h-4 w-4 rounded-full border-2 border-surface bg-primary"
                    aria-hidden="true"
                  ></div>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1">
                    <div>
                      <p className="text-body-md text-on-surface font-semibold">
                        Status changed to{" "}
                        <span className="text-primary">{event.newStatus}</span>
                      </p>
                      {event.oldStatus && (
                        <p className="text-label-sm text-on-surface-variant">
                          Previous status: {event.oldStatus}
                        </p>
                      )}
                      {event.remarks && (
                        <p className="text-body-sm text-on-surface mt-1 bg-surface-container-lowest p-2 rounded border border-outline-variant">
                          "{event.remarks}"
                        </p>
                      )}
                    </div>
                    <time
                      dateTime={event.updatedAt}
                      className="text-label-sm text-on-surface-variant whitespace-nowrap"
                    >
                      {formatDateTime(event.updatedAt)}
                    </time>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </article>
  );
}
