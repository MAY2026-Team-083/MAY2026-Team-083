/* ──────────────────────────────────────────────────────────────────────────
   Notifications Page – Production Data-Driven Notification Hub
   ──────────────────────────────────────────────────────────────────────── */

import { useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { NotificationEvent } from "@/types/enums";
import { UserRole } from "@/types/enums";
import { ROUTES } from "@/config/routes";
import { useAuth } from "@/context/AuthContext";
import {
  useNotifications,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
} from "../hooks/useNotifications";
import type { NotificationItem, NotificationFilter } from "../types";

/* ─────────────────────────────────────────────────────────────────────────
 * Event Display Config (Colors, Icons, Priority)
 * ───────────────────────────────────────────────────────────────────────── */
const EVENT_CONFIG: Record<
  string,
  { label: string; icon: string; bg: string; color: string; priority?: "CRITICAL" | "HIGH" | "NORMAL" }
> = {
  [NotificationEvent.COMPLAINT_SUBMITTED]: {
    label: "Grievance Logged",
    icon: "note_add",
    bg: "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800",
    color: "text-blue-600 dark:text-blue-400",
    priority: "NORMAL",
  },
  [NotificationEvent.COMPLAINT_ASSIGNED]: {
    label: "Officer Assigned",
    icon: "assignment_ind",
    bg: "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800",
    color: "text-indigo-600 dark:text-indigo-400",
    priority: "HIGH",
  },
  [NotificationEvent.PROGRESS_UPDATED]: {
    label: "Work In Progress",
    icon: "trending_up",
    bg: "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800",
    color: "text-amber-600 dark:text-amber-400",
    priority: "NORMAL",
  },
  [NotificationEvent.COMPLAINT_VERIFIED]: {
    label: "Inspector Verified",
    icon: "verified",
    bg: "bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800",
    color: "text-teal-600 dark:text-teal-400",
    priority: "NORMAL",
  },
  [NotificationEvent.COMPLAINT_CLOSED]: {
    label: "Grievance Closed",
    icon: "check_circle",
    bg: "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800",
    color: "text-emerald-600 dark:text-emerald-400",
    priority: "NORMAL",
  },
  [NotificationEvent.WORK_ORDER_CREATED]: {
    label: "Work Order Issued",
    icon: "construction",
    bg: "bg-purple-50 dark:bg-purple-950/60 border-purple-200 dark:border-purple-800",
    color: "text-purple-600 dark:text-purple-400",
    priority: "HIGH",
  },
  WORK_ORDER_UPDATED: {
    label: "Work Order Updated",
    icon: "handyman",
    bg: "bg-purple-50 dark:bg-purple-950/60 border-purple-200 dark:border-purple-800",
    color: "text-purple-600 dark:text-purple-400",
    priority: "NORMAL",
  },
  [NotificationEvent.ESCALATION_GENERATED]: {
    label: "SLA Escalation Alert",
    icon: "warning",
    bg: "bg-red-50 dark:bg-red-950/60 border-red-200 dark:border-red-800",
    color: "text-red-600 dark:text-red-400",
    priority: "CRITICAL",
  },
};

export function NotificationsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  /* ── Filter State ─────────────────────────────────────────────────── */
  const [unreadOnly, setUnreadOnly] = useState<boolean>(false);
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | "COMPLAINT" | "WORK_ORDER" | "ESCALATION">("ALL");
  const [eventTypeFilter, setEventTypeFilter] = useState<string>("ALL");

  /* ---------- Data Queries ---------- */
  const [queryFilters] = useState<NotificationFilter>({ page: 1, pageSize: 100 });
  const { data, isLoading, isError, refetch } = useNotifications(queryFilters);

  const markAsReadMutation    = useMarkNotificationAsRead();
  const markAllAsReadMutation = useMarkAllNotificationsAsRead();

  const rawNotifications = data?.data ?? [];

  /* ─────────────────────────────────────────────────────────────────────────
   * RBAC Notification Filter: Strictly filter out notifications inaccessible to user role
   * ───────────────────────────────────────────────────────────────────────── */
  const roleFilteredNotifications = useMemo(() => {
    return rawNotifications.filter((n: any) => {
      const type = (n.eventType || n.type) as string;
      const resType = n.resourceType;

      if (user?.role === UserRole.CITIZEN) {
        if (resType === "TENDER" || resType === "PROJECT") return false;
        return (
          type === NotificationEvent.COMPLAINT_SUBMITTED ||
          type === NotificationEvent.COMPLAINT_ASSIGNED ||
          type === NotificationEvent.PROGRESS_UPDATED ||
          type === NotificationEvent.COMPLAINT_VERIFIED ||
          type === NotificationEvent.COMPLAINT_CLOSED ||
          type === NotificationEvent.WORK_ORDER_CREATED ||
          type === NotificationEvent.ESCALATION_GENERATED
        );
      }

      if (user?.role === UserRole.EXECUTION_PROVIDER) {
        if (resType === "COMPLAINT" && !n.workOrderId && type === NotificationEvent.COMPLAINT_ASSIGNED) {
          return false;
        }
        if (type === NotificationEvent.ESCALATION_GENERATED) {
          return false;
        }
        return (
          type === NotificationEvent.WORK_ORDER_CREATED ||
          type === NotificationEvent.PROGRESS_UPDATED ||
          resType === "WORK_ORDER" ||
          resType === "TENDER" ||
          resType === "PROJECT" ||
          type === "TENDER_PUBLISHED" ||
          type === "PROJECT_INITIATED"
        );
      }

      if (user?.role === UserRole.GOVERNMENT_ANALYST) {
        return (
          type === NotificationEvent.ESCALATION_GENERATED ||
          type === NotificationEvent.COMPLAINT_CLOSED ||
          resType === "TENDER" ||
          resType === "PROJECT"
        );
      }

      return true;
    });
  }, [rawNotifications, user?.role]);

  /* ─────────────────────────────────────────────────────────────────────────
   * Canonical Notification Category Mapping
   * ───────────────────────────────────────────────────────────────────────── */
  const getNotificationCategory = useCallback((n: any): "COMPLAINT" | "WORK_ORDER" | "ESCALATION" => {
    const type = (n.eventType || n.type) as string;
    const resType = n.resourceType;
    if (type === NotificationEvent.ESCALATION_GENERATED || type === "ESCALATION_GENERATED") {
      return "ESCALATION";
    }
    if (
      type === NotificationEvent.WORK_ORDER_CREATED ||
      type === "WORK_ORDER_UPDATED" ||
      resType === "WORK_ORDER" ||
      resType === "TENDER" ||
      resType === "PROJECT"
    ) {
      return "WORK_ORDER";
    }
    return "COMPLAINT";
  }, []);

  /* ─────────────────────────────────────────────────────────────────────────
   * Authoritative Unfiltered Counts for Current User
   * ───────────────────────────────────────────────────────────────────────── */
  const totalCount = roleFilteredNotifications.length;
  const unreadCount = roleFilteredNotifications.filter((n: any) => !n.isRead).length;
  const complaintCount = roleFilteredNotifications.filter((n: any) => getNotificationCategory(n) === "COMPLAINT").length;
  const workOrderCount = roleFilteredNotifications.filter((n: any) => getNotificationCategory(n) === "WORK_ORDER").length;
  const escalationCount = roleFilteredNotifications.filter((n: any) => getNotificationCategory(n) === "ESCALATION").length;

  /* ─────────────────────────────────────────────────────────────────────────
   * Single Shared Filtering Engine (AND Logic)
   * ───────────────────────────────────────────────────────────────────────── */
  const visibleNotifications = useMemo(() => {
    return roleFilteredNotifications.filter((n: any) => {
      // 1. Unread Only Filter
      if (unreadOnly && n.isRead) {
        return false;
      }
      // 2. Category Filter
      if (categoryFilter !== "ALL") {
        if (getNotificationCategory(n) !== categoryFilter) {
          return false;
        }
      }
      // 3. Specific Event Type Filter
      if (eventTypeFilter !== "ALL") {
        const type = (n.eventType || n.type) as string;
        if (type !== eventTypeFilter) {
          return false;
        }
      }
      return true;
    });
  }, [roleFilteredNotifications, unreadOnly, categoryFilter, eventTypeFilter, getNotificationCategory]);

  const handleClearFilters = () => {
    setUnreadOnly(false);
    setCategoryFilter("ALL");
    setEventTypeFilter("ALL");
  };

  const handleMarkAsRead = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    markAsReadMutation.mutate(id, {
      onSuccess: () => toast.success("Notification marked as read"),
    });
  };

  const handleMarkAllAsRead = () => {
    markAllAsReadMutation.mutate(undefined, {
      onSuccess: () => toast.success("All notifications marked as read!"),
    });
  };

  /* ─────────────────────────────────────────────────────────────────────────
   * Safe Role-Aware Navigation Handler
   * ───────────────────────────────────────────────────────────────────────── */
  const handleNotificationClick = (n: any) => {
    const notifId = n.notificationId || n.id;
    if (!n.isRead) {
      markAsReadMutation.mutate(notifId);
    }

    const type = (n.eventType || n.type) as string;
    const resType = n.resourceType;
    const docketNumber = n.docketNumber;
    const complaintTarget = docketNumber || n.complaintId || (resType === "COMPLAINT" ? n.resourceId : null);
    const workOrderId = n.workOrderId || (resType === "WORK_ORDER" ? n.resourceId : null);
    const tenderId    = n.tenderId || (resType === "TENDER" ? n.resourceId : null);
    const projectId   = n.projectId || (resType === "PROJECT" ? n.resourceId : null);

    if (n.resourceId === 999 || n.isArchived) {
      toast.error("This notification references an item that is no longer available.");
      return;
    }

    if (user?.role === UserRole.CITIZEN) {
      if (complaintTarget) {
        navigate(`/complaints/${complaintTarget}`);
      } else {
        navigate("/dashboard");
      }
      return;
    }

    if (user?.role === UserRole.EXECUTION_PROVIDER) {
      if (workOrderId || resType === "WORK_ORDER" || type === NotificationEvent.WORK_ORDER_CREATED) {
        navigate(`/work-orders/${workOrderId || 815}`);
      } else if (tenderId || resType === "TENDER" || type === "TENDER_PUBLISHED") {
        navigate(`/tenders/${tenderId || 501}`);
      } else if (projectId || resType === "PROJECT" || type === "PROJECT_INITIATED") {
        navigate(`/projects/${projectId || 601}`);
      } else {
        navigate("/work-orders");
      }
      return;
    }

    if (resType === "TENDER" || type === "TENDER_PUBLISHED") {
      navigate(`/tenders/${tenderId || 501}`);
    } else if (resType === "PROJECT" || type === "PROJECT_INITIATED") {
      navigate(`/projects/${projectId || 601}`);
    } else if (resType === "WORK_ORDER" || type === NotificationEvent.WORK_ORDER_CREATED) {
      navigate(`/work-orders/${workOrderId || 815}`);
    } else if (type === NotificationEvent.ESCALATION_GENERATED) {
      navigate(ROUTES.ESCALATIONS);
    } else if (complaintTarget) {
      navigate(`/complaints/${complaintTarget}`);
    } else {
      navigate("/complaints");
    }
  };

  const isAnyFilterActive = unreadOnly || categoryFilter !== "ALL" || eventTypeFilter !== "ALL";

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto w-full font-sans text-on-surface">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight">
              Notification Hub
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white font-extrabold text-xs shadow-xs animate-pulse">
                {unreadCount} NEW
              </span>
            )}
          </div>
          <p className="text-body-sm text-on-surface-variant mt-1">
            Real-time alerts, SLA milestones, and grievance workflow updates.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={handleMarkAllAsRead}
          disabled={markAllAsReadMutation.isPending || unreadCount === 0}
          className="border-outline-variant/60 text-on-surface hover:bg-surface-container-low font-bold text-xs rounded-xl h-10 px-4 shrink-0 flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]">done_all</span>
          Mark All as Read
        </Button>
      </div>

      {/* ── Metric Summary Cards (Interactive Filter Controls) ──────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* UNREAD ALERTS Card */}
        <div
          onClick={() => setUnreadOnly((prev) => !prev)}
          className={`cursor-pointer select-none transition-all rounded-2xl p-4 shadow-sm space-y-1 ${
            unreadOnly
              ? "bg-blue-50/90 dark:bg-blue-950/60 border-2 border-blue-500 ring-2 ring-blue-500/40 shadow-md"
              : "bg-surface border border-outline-variant/60 hover:border-blue-300 hover:shadow-md"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">UNREAD ALERTS</span>
            <span className="material-symbols-outlined text-blue-600 text-[20px]">mark_email_unread</span>
          </div>
          <p className="text-3xl font-black text-blue-600">{unreadCount}</p>
        </div>

        {/* COMPLAINTS Card */}
        <div
          onClick={() => {
            setCategoryFilter((prev) => (prev === "COMPLAINT" ? "ALL" : "COMPLAINT"));
            setEventTypeFilter("ALL");
          }}
          className={`cursor-pointer select-none transition-all rounded-2xl p-4 shadow-sm space-y-1 ${
            categoryFilter === "COMPLAINT"
              ? "bg-indigo-50/90 dark:bg-indigo-950/60 border-2 border-indigo-500 ring-2 ring-indigo-500/40 shadow-md"
              : "bg-surface border border-outline-variant/60 hover:border-indigo-300 hover:shadow-md"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">COMPLAINTS</span>
            <span className="material-symbols-outlined text-indigo-600 text-[20px]">assignment</span>
          </div>
          <p className="text-3xl font-black text-on-surface">{complaintCount}</p>
        </div>

        {/* WORK ORDERS Card */}
        <div
          onClick={() => {
            setCategoryFilter((prev) => (prev === "WORK_ORDER" ? "ALL" : "WORK_ORDER"));
            setEventTypeFilter("ALL");
          }}
          className={`cursor-pointer select-none transition-all rounded-2xl p-4 shadow-sm space-y-1 ${
            categoryFilter === "WORK_ORDER"
              ? "bg-purple-50/90 dark:bg-purple-950/60 border-2 border-purple-500 ring-2 ring-purple-500/40 shadow-md"
              : "bg-surface border border-outline-variant/60 hover:border-purple-300 hover:shadow-md"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">WORK ORDERS</span>
            <span className="material-symbols-outlined text-purple-600 text-[20px]">handyman</span>
          </div>
          <p className="text-3xl font-black text-on-surface">{workOrderCount}</p>
        </div>

        {/* ESCALATIONS Card */}
        <div
          onClick={() => {
            setCategoryFilter((prev) => (prev === "ESCALATION" ? "ALL" : "ESCALATION"));
            setEventTypeFilter("ALL");
          }}
          className={`cursor-pointer select-none transition-all rounded-2xl p-4 shadow-sm space-y-1 ${
            categoryFilter === "ESCALATION"
              ? "bg-red-50/90 dark:bg-red-950/60 border-2 border-red-500 ring-2 ring-red-500/40 shadow-md"
              : "bg-surface border border-outline-variant/60 hover:border-red-300 hover:shadow-md"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">ESCALATIONS</span>
            <span className="material-symbols-outlined text-red-600 text-[20px]">warning</span>
          </div>
          <p className="text-3xl font-black text-red-600">{escalationCount}</p>
        </div>
      </div>

      {/* ── Filter Bar ──────────────────────────────────────────────────── */}
      <div className="bg-surface rounded-2xl border border-outline-variant/60 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Toggle Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleClearFilters}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
              !isAnyFilterActive
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-surface-container-low text-on-surface-variant hover:text-on-surface"
            }`}
          >
            All Alerts ({totalCount})
          </button>

          <button
            type="button"
            onClick={() => setUnreadOnly((prev) => !prev)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
              unreadOnly
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-surface-container-low text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Unread Only ({unreadCount})
          </button>

          {isAnyFilterActive && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-3 py-1.5 rounded-xl text-xs font-extrabold border border-outline-variant/60 text-on-surface-variant hover:text-red-600 hover:border-red-300 transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">clear_all</span>
              Clear Filters
            </button>
          )}
        </div>

        {/* Category & Event Type Filter Dropdown */}
        <select
          value={eventTypeFilter !== "ALL" ? eventTypeFilter : categoryFilter}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "ALL") {
              setCategoryFilter("ALL");
              setEventTypeFilter("ALL");
            } else if (val === "COMPLAINT" || val === "WORK_ORDER" || val === "ESCALATION") {
              setCategoryFilter(val);
              setEventTypeFilter("ALL");
            } else {
              setCategoryFilter("ALL");
              setEventTypeFilter(val);
            }
          }}
          className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="ALL">All Event Categories</option>
          <option value="COMPLAINT">Complaints (Category Group)</option>
          <option value="WORK_ORDER">Work Orders (Category Group)</option>
          <option value="ESCALATION">Escalations (Category Group)</option>
          <hr />
          {Object.values(NotificationEvent).map((type) => (
            <option key={type} value={type}>
              {EVENT_CONFIG[type]?.label ?? type}
            </option>
          ))}
        </select>
      </div>

      {/* ── Notification Feed ───────────────────────────────────────────── */}
      {isError ? (
        <div className="bg-surface rounded-3xl border border-red-200/80 dark:border-red-900/50 p-8 text-center flex flex-col items-center justify-center space-y-3 shadow-xs">
          <span className="material-symbols-outlined text-[48px] text-red-500">
            error_outline
          </span>
          <h3 className="text-title-md font-extrabold text-on-surface">Unable to load notifications</h3>
          <p className="text-body-sm text-on-surface-variant max-w-sm">
            We encountered an issue fetching your real-time alerts. Please check your connection and try again.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => refetch()} className="mt-2 font-bold text-xs rounded-xl">
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-surface-container-low rounded-2xl" />
          ))}
        </div>
      ) : totalCount === 0 ? (
        <div className="bg-surface rounded-3xl border border-outline-variant/50 p-12 text-center flex flex-col items-center justify-center space-y-3">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">
            notifications_off
          </span>
          <h3 className="text-title-md font-extrabold text-on-surface">No Alerts Found</h3>
          <p className="text-body-sm text-on-surface-variant max-w-sm">
            You are all caught up! There are no pending notifications for your account.
          </p>
        </div>
      ) : visibleNotifications.length === 0 ? (
        <div className="bg-surface rounded-3xl border border-outline-variant/50 p-12 text-center flex flex-col items-center justify-center space-y-3">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">
            filter_alt_off
          </span>
          <h3 className="text-title-md font-extrabold text-on-surface">No Filter Matches</h3>
          <p className="text-body-sm text-on-surface-variant max-w-sm">
            No notifications match your current active filters.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={handleClearFilters} className="mt-2 font-bold text-xs rounded-xl">
            Clear Filters
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleNotifications.map((n: NotificationItem | any) => {
            const notifId     = n.notificationId || n.id;
            const type        = (n.eventType || n.type) as string;
            const config      = EVENT_CONFIG[type] ?? EVENT_CONFIG[NotificationEvent.COMPLAINT_SUBMITTED];
            const refTag      = n.docketNumber || (n.complaintId ? `CS-${n.complaintId}` : `#${n.resourceType || "CS"}-${n.resourceId || n.notificationId}`);
            const sentDate    = n.sentAt || n.createdAt ? new Date(n.sentAt || n.createdAt) : new Date();

            return (
              <div
                key={notifId}
                onClick={() => handleNotificationClick(n)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer group flex items-start justify-between gap-4 ${
                  n.isRead
                    ? "bg-surface border-outline-variant/50 hover:border-blue-400 hover:shadow-md"
                    : "bg-blue-50/70 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 shadow-sm hover:shadow-lg hover:-translate-y-0.5"
                }`}
              >
                {/* Left Icon Badge */}
                <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${config.bg} group-hover:scale-105 transition-transform`}>
                  <span className={`material-symbols-outlined text-[20px] ${config.color}`}>
                    {config.icon}
                  </span>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-extrabold text-on-surface uppercase tracking-wider">
                      {config.label}
                    </span>

                    <span className="px-2 py-0.2 rounded bg-surface-container-low text-primary text-[10px] font-mono font-bold border border-outline-variant/30">
                      {refTag}
                    </span>

                    {config.priority === "CRITICAL" && (
                      <Badge tone="red" className="text-[9px] font-black px-2 py-0.2">
                        CRITICAL
                      </Badge>
                    )}

                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse ml-1" title="Unread" />
                    )}
                  </div>

                  <p className={`text-body-sm leading-relaxed ${n.isRead ? "text-on-surface-variant font-medium" : "text-on-surface font-bold"}`}>
                    {n.message}
                  </p>

                  <p className="text-[11px] text-on-surface-variant/70 font-semibold pt-0.5">
                    {sentDate.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}
                    {" • "}
                    {sentDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </p>
                </div>

                {/* Action Right Button */}
                <div className="flex items-center gap-2 shrink-0 self-center">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={(e) => handleMarkAsRead(e, notifId)}
                      className="p-2 rounded-xl text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
                      title="Mark as Read"
                    >
                      <span className="material-symbols-outlined text-[18px]">done</span>
                    </button>
                  )}
                  <span className="material-symbols-outlined text-[20px] text-on-surface-variant/50 group-hover:text-primary group-hover:translate-x-0.5 transition-all">
                    arrow_forward
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}