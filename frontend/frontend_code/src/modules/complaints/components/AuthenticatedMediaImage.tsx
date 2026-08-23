import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";

/**
 * Fetches a private media object's bytes through the authenticated streaming
 * endpoint (`GET /media/{id}/content`) and exposes them as a blob: URL, since
 * the storage bucket is private and can't be linked to directly with <img src>.
 */
function useMediaBlobUrl(mediaId: number) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;

    setUrl(null);
    setError(false);

    apiClient
      .get(`/media/${mediaId}/content`, { responseType: "blob" })
      .then((res) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(res.data);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [mediaId]);

  return { url, error };
}

export interface AuthenticatedMediaImageProps {
  mediaId: number;
  alt: string;
  className?: string;
  onClick?: () => void;
}

export function AuthenticatedMediaImage({ mediaId, alt, className, onClick }: AuthenticatedMediaImageProps) {
  const { url, error } = useMediaBlobUrl(mediaId);

  if (error) {
    return (
      <div className={`flex items-center justify-center bg-surface-container-low text-on-surface-variant/60 ${className ?? ""}`}>
        <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
          broken_image
        </span>
      </div>
    );
  }

  if (!url) {
    return <div className={`animate-pulse bg-surface-container-low ${className ?? ""}`} />;
  }

  return <img src={url} alt={alt} className={className} onClick={onClick} />;
}
