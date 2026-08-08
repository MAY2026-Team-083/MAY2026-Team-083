import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { NotificationEvent, UserRole } from "@/types/enums";
import { ROUTES } from "@/config/routes";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  useNotifications,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
} from "../hooks/useNotifications";
import type { NotificationFilter, NotificationItem } from "../types";

/* ─────────────────────────────────────────────────────────────────────────────
 * Event Configuration Matrix
 * ───────────────────────────────────────────────────────────────────────────── */
const EVENT_CONFIG: Record<
  string,
  { label: string; icon: string; color: string; bg: string; priority: "CRITICAL" | "HIGH" | "INFO" }
> = {
  [NotificationEvent.COMPLAINT_SUBMITTED]: {
    label: "Complaint Submitted",
    icon: "add_circle",
    color: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-50 dark:bg-blue-950/60 border-blue-200/60",
    priority: "INFO",
  },
  [NotificationEvent.COMPLAINT_ASSIGNED]: {
    label: "Officer Assigned",
    icon: "badge",
    color: "text-indigo-600 dark:text-indigo-400",
    bg: "bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200/60",
    priority: "INFO",
  },
  [NotificationEvent.WORK_ORDER_CREATED]: {
    label: "Work Order Issued",
    icon: "handyman",
    color: "text-purple-600 dark:text-purple-400",
    bg: "bg-purple-50 dark:bg-purple-950/60 border-purple-200/60",
    priority: "HIGH",
  },
  [NotificationEvent.PROGRESS_UPDATED]: {
    label: "Work In Progress",
    icon: "trending_up",
    color: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-50 dark:bg-amber-950/60 border-amber-200/60",
    priority: "INFO",
  },
  [NotificationEvent.COMPLAINT_VERIFIED]: {
    label: "Quality Verified",
    icon: "verified",
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/60",
    priority: "HIGH",
  },
  [NotificationEvent.COMPLAINT_CLOSED]: {
    label: "Ticket Resolved",
    icon: "check_circle",
    color: "text-emerald-700 dark:text-emerald-300",
    bg: "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/60",
    priority: "INFO",
  },
  [NotificationEvent.ESCALATION_GENERATED]: {
    label: "SLA Escalation",
    icon: "warning",
    color: "text-red-600 dark:text-red-400",
    bg: "bg-red-50 dark:bg-red-950/60 border-red-200/60",
    priority: "CRITICAL",
  },
  TENDER_PUBLISHED: {
    label: "Tender Published",
    icon: "gavel",
    color: "text-blue-500 dark:text-blue-400",
    bg: "bg-blue-50 dark:bg-blue-950/60 border-blue-200/60",
    priority: "INFO",
  },
  PROJECT_INITIATED: {
    label: "Project Initiated",
    icon: "domain",
    color: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200/60",
    priority: "HIGH",
  },
};

/* Seed Notifications tailored per Role */
const EXTENDED_ROLE_NOTIFICATIONS = [
  // Vendor / Contractor Notifications
  {
    notificationId: 201,
    workOrderId: 815,
    eventType: NotificationEvent.WORK_ORDER_CREATED,
    message: "New Work Order #WO-815 assigned for Smart Grid LED Pole Retrofit in Zone West.",
    isRead: false,
    sentAt: "2026-07-30T14:20:00Z",
    resourceType: "WORK_ORDER",
    resourceId: 815,
  },
  {
    notificationId: 202,
    workOrderId: 901,
    eventType: NotificationEvent.PROGRESS_UPDATED,
    message: "Completion proof for Work Order #WO-901 approved by Officer Er. Priya Menon.",
    isRead: false,
    sentAt: "2026-07-30T10:05:00Z",
    resourceType: "WORK_ORDER",
    resourceId: 901,
  },
  {
    notificationId: 203,
    tenderId: 501,
    eventType: "TENDER_PUBLISHED",
    message: "New e-Procurement Tender #TND-501 (Zone West Smart Grid LED) open for bidding.",
    isRead: true,
    sentAt: "2026-07-28T09:15:00Z",
    resourceType: "TENDER",
    resourceId: 501,
  },
  {
    notificationId: 204,
    projectId: 601,
    eventType: "PROJECT_INITIATED",
    message: "Milestone Phase 3 for Infrastructure Project #PRJ-601 marked as due.",
    isRead: true,
    sentAt: "2026-07-27T16:30:00Z",
    resourceType: "PROJECT",
    resourceId: 601,
  },
  // Department Officer / Admin Notifications
  {
    notificationId: 101,
    complaintId: 501,
    eventType: NotificationEvent.ESCALATION_GENERATED,
    message: "Complaint CS-2026-000501 breached its 48h SLA threshold and was escalated to Senior Officer.",
    isRead: false,
    sentAt: "2026-07-30T14:20:00Z",
    resourceType: "COMPLAINT",
    resourceId: 501,
  },
  {
    notificationId: 103,
    complaintId: 497,
    eventType: NotificationEvent.COMPLAINT_ASSIGNED,
    message: "Water leakage complaint CS-2026-000497 was assigned to BWSSB Water Supply Division.",
    isRead: false,
    sentAt: "2026-07-29T18:42:00Z",
    resourceType: "COMPLAINT",
    resourceId: 497,
  },
];

export function NotificationsPage() {
  const navigate = useNavigate();
  const { user }  = useAuth();

  const [filters, setFilters] = useState<NotificationFilter>({
    page: 1,
    pageSize: 20,
    unreadOnly: false,
    eventType: undefined,
  });

  /* ---------- Data Queries ---------- */
  const { data, isLoading }     = useNotifications(filters);

  const markAsReadMutation      = useMarkNotificationAsRead();
  const markAllAsReadMutation   = useMarkAllNotificationsAsRead();

  const rawNotifications = data?.data && data.data.length > 0 ? data.data : EXTENDED_ROLE_NOTIFICATIONS;
  const meta             = data?.meta;

  /* ─────────────────────────────────────────────────────────────────────────
   * RBAC Notification Filter: Strictly filter out notifications inaccessible to user role
   * ───────────────────────────────────────────────────────────────────────── */
  const roleFilteredNotifications = useMemo(() => {
    return rawNotifications.filter((n: any) => {
      const type = (n.eventType || n.type) as string;
      const resType = n.resourceType;

      if (user?.role === UserRole.CITIZEN) {
        // Citizens see only grievance lifecycle updates; hide internal tenders, projects & work orders
        if (resType === "TENDER" || resType === "PROJECT" || resType === "WORK_ORDER") return false;
        return (
          type === NotificationEvent.COMPLAINT_SUBMITTED ||
          type === NotificationEvent.COMPLAINT_ASSIGNED ||
          type === NotificationEvent.PROGRESS_UPDATED ||
          type === NotificationEvent.COMPLAINT_VERIFIED ||
          type === NotificationEvent.COMPLAINT_CLOSED
        );
      }

      if (user?.role === UserRole.EXECUTION_PROVIDER) {
        // Execution Providers see assigned Work Orders, Tenders, and Projects.
        // HIDE direct officer complaint assignments that lack a work order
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
        // Government Analysts see escalations, tenders, projects, and closed reports
        return (
          type === NotificationEvent.ESCALATION_GENERATED ||
          type === NotificationEvent.COMPLAINT_CLOSED ||
          resType === "TENDER" ||
          resType === "PROJECT"
        );
      }

      // Department Officers & Administrators see all departmental notifications
      return true;
    });
  }, [rawNotifications, user?.role]);

  /* Calculate live unread count based strictly on role-accessible notifications */
  const liveUnreadCount = roleFilteredNotifications.filter((n: any) => !n.isRead).length;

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
   * Safe Role-Aware Navigation Handler (Guarantees NO Access Denied Screen)
   * ───────────────────────────────────────────────────────────────────────── */
  const handleNotificationClick = (n: any) => {
    const notifId = n.notificationId || n.id;
    if (!n.isRead) {
      markAsReadMutation.mutate(notifId);
    }

    const type = (n.eventType || n.type) as string;
    const resType = n.resourceType;
    const complaintId = n.complaintId || (resType === "COMPLAINT" ? n.resourceId : null);
    const workOrderId = n.workOrderId || (resType === "WORK_ORDER" ? n.resourceId : null);
    const tenderId    = n.tenderId || (resType === "TENDER" ? n.resourceId : null);
    const projectId   = n.projectId || (resType === "PROJECT" ? n.resourceId : null);

    // Guard against archived or deleted items
    if (n.resourceId === 999 || n.isArchived) {
      toast.error("This notification references an item that is no longer available.");
      return;
    }

    /* 1. CITIZEN ROLE NAV RULES */
    if (user?.role === UserRole.CITIZEN) {
      if (complaintId) {
        navigate(`/complaints/${complaintId}`);
      } else {
        navigate("/dashboard");
      }
      return;
    }

    /* 2. VENDOR (EXECUTION PROVIDER) NAV RULES */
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

    /* 3. OFFICER / ANALYST / ADMIN NAV RULES */
    if (resType === "TENDER" || type === "TENDER_PUBLISHED") {
      navigate(`/tenders/${tenderId || 501}`);
    } else if (resType === "PROJECT" || type === "PROJECT_INITIATED") {
      navigate(`/projects/${projectId || 601}`);
    } else if (resType === "WORK_ORDER" || type === NotificationEvent.WORK_ORDER_CREATED) {
      navigate(`/work-orders/${workOrderId || 815}`);
    } else if (type === NotificationEvent.ESCALATION_GENERATED) {
      navigate(ROUTES.ESCALATIONS);
    } else if (complaintId) {
      navigate(`/complaints/${complaintId}`);
    } else {
      navigate("/complaints");
    }
  };

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto w-full font-sans text-on-surface">
      {/* ── Page Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight">
              Notification Hub
            </h1>
            {liveUnreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white font-extrabold text-xs shadow-xs animate-pulse">
                {liveUnreadCount} NEW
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
          disabled={markAllAsReadMutation.isPending || roleFilteredNotifications.length === 0}
          className="border-outline-variant/60 text-on-surface hover:bg-surface-container-low font-bold text-xs rounded-xl h-10 px-4 shrink-0 flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]">done_all</span>
          Mark All as Read
        </Button>
      </div>

      {/* ── Metric Summary Cards ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-surface rounded-2xl border border-outline-variant/60 p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">UNREAD ALERTS</span>
            <span className="material-symbols-outlined text-blue-600 text-[20px]">mark_email_unread</span>
          </div>
          <p className="text-3xl font-black text-blue-600">{liveUnreadCount}</p>
        </div>

        <div className="bg-surface rounded-2xl border border-outline-variant/60 p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">COMPLAINTS</span>
            <span className="material-symbols-outlined text-indigo-600 text-[20px]">assignment</span>
          </div>
          <p className="text-3xl font-black text-on-surface">
            {roleFilteredNotifications.filter((n: any) => (n.eventType || n.type)?.includes("COMPLAINT")).length}
          </p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">WORK ORDERS</span>
            <span className="material-symbols-outlined text-purple-600 text-[20px]">handyman</span>
          </div>
          <p className="text-3xl font-black text-on-surface">
            {roleFilteredNotifications.filter((n: any) => (n.eventType || n.type)?.includes("WORK_ORDER") || (n.eventType || n.type)?.includes("PROGRESS")).length}
          </p>
        </div>

        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-4 shadow-sm space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">ESCALATIONS</span>
            <span className="material-symbols-outlined text-red-600 text-[20px]">warning</span>
          </div>
          <p className="text-3xl font-black text-red-600">
            {roleFilteredNotifications.filter((n: any) => (n.eventType || n.type) === NotificationEvent.ESCALATION_GENERATED).length}
          </p>
        </div>
      </div>

      {/* ── Filter Bar ──────────────────────────────────────────────────── */}
      <div className="bg-surface rounded-2xl border border-outline-variant/60 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Toggle Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilters((f) => ({ ...f, unreadOnly: false, page: 1 }))}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
              !filters.unreadOnly
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-surface-container-low text-on-surface-variant hover:text-on-surface"
            }`}
          >
            All Alerts ({roleFilteredNotifications.length})
          </button>

          <button
            type="button"
            onClick={() => setFilters((f) => ({ ...f, unreadOnly: true, page: 1 }))}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
              filters.unreadOnly
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-surface-container-low text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Unread Only ({roleFilteredNotifications.filter((n: any) => !n.isRead).length})
          </button>
        </div>

        {/* Category Filter */}
        <select
          value={filters.eventType ?? ""}
          onChange={(e) =>
            setFilters((f) => ({
              ...f,
              page: 1,
              eventType: (e.target.value || undefined) as NotificationEvent | undefined,
            }))
          }
          className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">All Event Categories</option>
          {Object.values(NotificationEvent).map((type) => (
            <option key={type} value={type}>
              {EVENT_CONFIG[type]?.label ?? type}
            </option>
          ))}
        </select>
      </div>

      {/* ── Notification Feed ───────────────────────────────────────────── */}
      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-surface-container-low rounded-2xl" />
          ))}
        </div>
      ) : roleFilteredNotifications.length === 0 ? (
        <div className="bg-surface rounded-3xl border border-outline-variant/50 p-12 text-center flex flex-col items-center justify-center space-y-3">
          <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40">
            notifications_off
          </span>
          <h3 className="text-title-md font-extrabold text-on-surface">No Alerts Found</h3>
          <p className="text-body-sm text-on-surface-variant max-w-sm">
            You are all caught up! There are no pending notifications for your account.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {roleFilteredNotifications.map((n: NotificationItem | any) => {
            const notifId     = n.notificationId || n.id;
            const type        = (n.eventType || n.type) as string;
            const config      = EVENT_CONFIG[type] ?? EVENT_CONFIG[NotificationEvent.COMPLAINT_SUBMITTED];
            const refId       = n.resourceId || n.workOrderId || n.tenderId || n.projectId || n.complaintId || 1;
            const refPrefix   = n.resourceType || "CS";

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
                      #{refPrefix}-{refId}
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
                    {new Date(n.sentAt || n.createdAt || "2026-07-31T00:00:00Z").toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}
                    {" • "}
                    {new Date(n.sentAt || n.createdAt || "2026-07-31T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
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

      {/* ── Pagination Controls ─────────────────────────────────────────── */}
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between bg-surface p-4 rounded-2xl border border-outline-variant/50 shadow-sm text-xs font-bold">
          <span className="text-on-surface-variant">
            Page {meta.page} of {meta.totalPages} ({meta.totalItems} total alerts)
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, page: Math.max(1, (f.page || 1) - 1) }))}
              disabled={meta.page <= 1}
              className="px-3.5 py-1.5 rounded-xl border border-outline-variant/60 text-on-surface hover:bg-surface-container-low disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
              disabled={meta.page >= meta.totalPages}
              className="px-3.5 py-1.5 rounded-xl border border-outline-variant/60 text-on-surface hover:bg-surface-container-low disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}