import React from "react";
import { Skeleton } from "./Skeleton";
import { Button } from "./Button";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";

/* ── KPI Skeleton Card ── */
export const SkeletonKpiCard: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={`p-5 bg-surface-container/60 border border-outline-variant/30 rounded-2xl space-y-3 ${className}`}>
    <div className="flex justify-between items-center">
      <Skeleton variant="text" width="60%" height={16} />
      <Skeleton variant="circular" width={24} height={24} />
    </div>
    <Skeleton variant="text" width="40%" height={32} />
    <Skeleton variant="text" width="50%" height={14} />
  </div>
);

/* ── Table Skeleton ── */
export const SkeletonTable: React.FC<{ rows?: number; columns?: number }> = ({ rows = 5, columns = 6 }) => (
  <div className="w-full bg-surface-container/40 border border-outline-variant/30 rounded-2xl overflow-hidden p-4 space-y-4">
    <div className="flex gap-4 pb-2 border-b border-outline-variant/30">
      {Array.from({ length: columns }).map((_, i) => (
        <Skeleton key={i} variant="text" height={20} className="flex-1" />
      ))}
    </div>
    {Array.from({ length: rows }).map((_, r) => (
      <div key={r} className="flex gap-4 items-center py-2">
        {Array.from({ length: columns }).map((_, c) => (
          <Skeleton key={c} variant="text" height={16} className="flex-1" />
        ))}
      </div>
    ))}
  </div>
);

/* ── Chart Skeleton ── */
export const SkeletonChart: React.FC = () => (
  <div className="w-full h-64 p-6 bg-surface-container/40 border border-outline-variant/30 rounded-2xl flex flex-col justify-between">
    <div className="flex justify-between items-center">
      <Skeleton variant="text" width="30%" height={20} />
      <Skeleton variant="text" width="20%" height={16} />
    </div>
    <div className="flex items-end justify-between gap-3 h-40 pt-4">
      {Array.from({ length: 12 }).map((_, i) => (
        <Skeleton key={i} variant="rectangular" height={`${20 + (i % 5) * 18}%`} className="flex-1 rounded-t-md" />
      ))}
    </div>
  </div>
);

/* ── Shared Error State ── */
export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Failed to load data",
  message = "An unexpected error occurred while communicating with the server.",
  onRetry,
  className = "",
}) => (
  <div className={`p-8 bg-error-container/20 border border-error/30 rounded-2xl text-center space-y-4 max-w-md mx-auto ${className}`}>
    <div className="w-12 h-12 rounded-full bg-error/10 text-error flex items-center justify-center mx-auto">
      <AlertCircle className="w-6 h-6" />
    </div>
    <div className="space-y-1">
      <h3 className="text-base font-semibold text-on-surface">{title}</h3>
      <p className="text-sm text-on-surface-variant">{message}</p>
    </div>
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry} className="gap-2 border-error/40 text-error hover:bg-error/10">
        <RefreshCw className="w-4 h-4" /> Retry Request
      </Button>
    )}
  </div>
);

/* ── Shared Empty State ── */
export interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = "No records found",
  description = "No items match your current selection or search parameters.",
  icon,
  action,
  className = "",
}) => (
  <div className={`p-12 text-center bg-surface-container/30 border border-outline-variant/30 rounded-2xl space-y-4 max-w-lg mx-auto ${className}`}>
    <div className="w-14 h-14 rounded-full bg-surface-container-high flex items-center justify-center mx-auto text-on-surface-variant/70">
      {icon || <Inbox className="w-7 h-7" />}
    </div>
    <div className="space-y-1">
      <h3 className="text-lg font-medium text-on-surface">{title}</h3>
      <p className="text-sm text-on-surface-variant">{description}</p>
    </div>
    {action && <div className="pt-2">{action}</div>}
  </div>
);

/* ── Subtle Refetch Badge ── */
export const RefreshingBadge: React.FC = () => (
  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-primary bg-primary/10 border border-primary/20 rounded-full animate-pulse">
    <RefreshCw className="w-3 h-3 animate-spin" />
    Refreshing...
  </div>
);
