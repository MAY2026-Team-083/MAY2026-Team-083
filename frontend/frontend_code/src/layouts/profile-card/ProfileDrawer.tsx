// ─────────────────────────────────────────────────────────────────────────────
// ProfileDrawer — Full right-side slide-over panel with authoritative details
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useNotificationContext } from "@/context/NotificationContext";
import { ROUTES } from "@/config/routes";
import {
  useProfile,
  useMyStats,
  useMyActivity,
  useSubmitFeedback,
  useMyPermissions,
} from "@/modules/profile/hooks/useProfile";
import {
  ROLE_BADGE,
  getMenuSections,
} from "./types";
import { ProfileAvatar } from "./ProfileAvatar";

import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";

interface ProfileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const THEME_OPTIONS: { value: string; icon: string; label: string }[] = [
  { value: "dark",   icon: "dark_mode",           label: "Dark"   },
  { value: "light",  icon: "light_mode",          label: "Light"  },
  { value: "system", icon: "settings_brightness", label: "System" },
];

function useCurrentTheme() {
  const [theme, setTheme] = useState<string>(() => localStorage.getItem("civicsaathi_theme") ?? "dark");
  function change(t: string) {
    setTheme(t);
    localStorage.setItem("civicsaathi_theme", t);
    const root = document.documentElement;
    root.classList.remove("dark", "light");
    if (t !== "system") root.classList.add(t);
  }
  return { theme, change };
}

export function ProfileDrawer({ isOpen, onClose }: ProfileDrawerProps) {
  const { user: authUser, logout } = useAuth();
  const { data: profile } = useProfile();
  const { data: stats, isLoading: statsLoading } = useMyStats();
  const { data: activities, isLoading: activityLoading } = useMyActivity();
  const { data: permissionsData, isLoading: permissionsLoading } = useMyPermissions();
  const submitFeedbackMutation = useSubmitFeedback();

  const user = profile ?? authUser ?? null;
  const { unreadCount } = useNotificationContext();
  const navigate = useNavigate();
  const { theme, change: setTheme } = useCurrentTheme();
  const overlayRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Active Modals
  const [activeModal, setActiveModal] = useState<"feedback" | "activity" | "permissions" | "about" | null>(null);

  // Feedback form state
  const [feedbackCategory, setFeedbackCategory] = useState("General Feedback");
  const [feedbackMessage, setFeedbackMessage]   = useState("");
  const [feedbackError, setFeedbackError]       = useState<string | null>(null);
  const [feedbackSent, setFeedbackSent]         = useState(false);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (activeModal) setActiveModal(null);
        else onClose();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, activeModal, onClose]);

  // Focus trap
  useEffect(() => {
    if (isOpen) {
      drawerRef.current?.focus();
    }
  }, [isOpen]);

  if (!user) return null;

  const roleBadge = ROLE_BADGE[user.role] ?? ROLE_BADGE.CITIZEN;
  const menuSections = getMenuSections(user.role, unreadCount);

  // Authoritative Last Login formatting
  let formattedLastLogin = "First Login";
  if (user.lastLoginAt) {
    try {
      formattedLastLogin = new Date(user.lastLoginAt).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (_e) {
      formattedLastLogin = String(user.lastLoginAt);
    }
  }

  function handleAction(action?: string) {
    if (action === "logout") {
      onClose();
      logout();
      navigate(ROUTES.LOGIN);
      toast.success("Signed out successfully.");
    } else if (action === "feedback") {
      setFeedbackCategory("General Feedback");
      setFeedbackMessage("");
      setFeedbackError(null);
      setFeedbackSent(false);
      setActiveModal("feedback");
    } else if (action === "activity") {
      setActiveModal("activity");
    } else if (action === "permissions") {
      setActiveModal("permissions");
    } else if (action === "about") {
      setActiveModal("about");
    }
  }

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError(null);

    const trimmed = feedbackMessage.trim();
    if (!trimmed || trimmed.length < 5) {
      setFeedbackError("Feedback message must be at least 5 characters long.");
      return;
    }

    submitFeedbackMutation.mutate(
      { category: feedbackCategory, message: trimmed },
      {
        onSuccess: () => {
          setFeedbackSent(true);
          toast.success("Thank you! Your feedback has been submitted.");
        },
        onError: (err: any) => {
          const msg = err.response?.data?.message || err.message || "Failed to submit feedback.";
          setFeedbackError(msg);
          toast.error(msg);
        },
      }
    );
  };

  return (
    <>
      {/* Backdrop */}
      <div
        ref={overlayRef}
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Drawer panel */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="User profile panel"
        tabIndex={-1}
        className={`fixed right-0 top-0 bottom-0 z-[70] w-full sm:w-[400px] bg-surface border-l border-outline-variant/50 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out focus:outline-none ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* ── Drawer Header ──────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant/40 shrink-0">
          <h2 className="text-base font-extrabold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-blue-400">account_circle</span>
            Account Panel
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile panel"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* ── Scrollable Body ────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto no-scrollbar">

          {/* Profile Hero */}
          <div className="relative bg-gradient-to-br from-blue-600/15 via-indigo-600/10 to-purple-600/5 px-5 pt-6 pb-5 border-b border-outline-variant/30">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl pointer-events-none" />

            <div className="flex items-start gap-4 relative">
              <ProfileAvatar
                fullName={user.fullName || ""}
                size="lg"
                showPresence={false}
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-black text-on-surface truncate leading-tight">
                    {user.fullName || "User"}
                  </h3>
                  {/* Truthful verified badge */}
                  {user.isVerified && (
                    <span
                      className="material-symbols-outlined text-blue-400 text-[18px]"
                      title="Verified Account"
                      aria-label="Verified account"
                    >
                      verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-on-surface-variant font-medium mt-0.5">{user.email}</p>

                <span className={`inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-full border text-[10px] font-black ${roleBadge.color} ${roleBadge.bg} ${roleBadge.border}`}>
                  <span className="material-symbols-outlined text-[11px]">badge</span>
                  {roleBadge.label}
                </span>
              </div>
            </div>

            {/* Authoritative Last Login & User ID */}
            <div className="mt-4 flex items-center justify-between text-[10px] font-medium text-on-surface-variant">
              <div className="flex items-center gap-1.5" title="Authoritative previous authentication time">
                <span className="material-symbols-outlined text-[13px]">schedule</span>
                Last login {formattedLastLogin}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[13px]">person</span>
                ID #{user.userId}
              </div>
            </div>
          </div>

          {/* ── Dynamic Database Quick Stats ─────────────────────────────── */}
          <div className="px-5 py-4 border-b border-outline-variant/30">
            <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest mb-2.5">
              Quick Stats
            </p>
            {statsLoading ? (
              <div className="grid grid-cols-2 gap-3 animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-14 bg-surface-container-low rounded-2xl border border-outline-variant/40" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-surface-container-low rounded-2xl border border-outline-variant/40 p-3 flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-blue-400">report</span>
                  <div>
                    <p className="text-sm font-black text-on-surface leading-tight">{stats?.submitted ?? 0}</p>
                    <p className="text-[10px] text-on-surface-variant font-medium">Submitted</p>
                  </div>
                </div>

                <div className="bg-surface-container-low rounded-2xl border border-outline-variant/40 p-3 flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-emerald-400">check_circle</span>
                  <div>
                    <p className="text-sm font-black text-on-surface leading-tight">{stats?.resolved ?? 0}</p>
                    <p className="text-[10px] text-on-surface-variant font-medium">Resolved</p>
                  </div>
                </div>

                <div className="bg-surface-container-low rounded-2xl border border-outline-variant/40 p-3 flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-amber-400">pending</span>
                  <div>
                    <p className="text-sm font-black text-on-surface leading-tight">{stats?.pending ?? 0}</p>
                    <p className="text-[10px] text-on-surface-variant font-medium">Pending</p>
                  </div>
                </div>

                <div className="bg-surface-container-low rounded-2xl border border-outline-variant/40 p-3 flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-purple-400">timer</span>
                  <div>
                    <p className="text-sm font-black text-on-surface leading-tight">{stats?.avgDays ?? "N/A"}</p>
                    <p className="text-[10px] text-on-surface-variant font-medium">Avg. Days</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── Theme Toggle ───────────────────────────────────────────── */}
          <div className="px-5 py-4 border-b border-outline-variant/30">
            <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest mb-2.5">
              Appearance
            </p>
            <div className="flex gap-2">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  aria-pressed={theme === t.value}
                  onClick={() => setTheme(t.value)}
                  className={`flex-1 flex flex-col items-center gap-1.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    theme === t.value
                      ? "border-blue-500/60 bg-blue-500/10 text-blue-400 shadow-sm"
                      : "border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">{t.icon}</span>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* ── Notifications Preview ──────────────────────────────────── */}
          {unreadCount > 0 && (
            <div className="px-5 py-4 border-b border-outline-variant/30">
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest">
                  Notifications
                </p>
                <Link
                  to={ROUTES.NOTIFICATIONS}
                  onClick={onClose}
                  className="text-[10px] font-bold text-blue-400 hover:underline flex items-center gap-0.5"
                >
                  View All
                  <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                </Link>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40">
                <div className="w-8 h-8 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-red-400 text-[18px]">notifications</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-on-surface">{unreadCount} unread notification{unreadCount > 1 ? "s" : ""}</p>
                  <p className="text-[10px] text-on-surface-variant font-medium truncate">
                    Click "View All" to see all notifications
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── Menu Sections ─────────────────────────────────────────── */}
          <nav aria-label="Profile menu">
            {menuSections.map((section, si) => (
              <div
                key={si}
                className={`px-3 py-2 ${si < menuSections.length - 1 ? "border-b border-outline-variant/20" : ""}`}
              >
                {section.heading && (
                  <p className="text-[9px] font-black text-on-surface-variant uppercase tracking-widest px-2 pt-2 pb-1">
                    {section.heading}
                  </p>
                )}
                {section.items.map((item) => {
                  const isDanger = item.danger;
                  const baseClass = `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                    isDanger
                      ? "text-red-400 hover:bg-red-500/10"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
                  }`;

                  if (item.to) {
                    return (
                      <Link
                        key={item.label}
                        to={item.to}
                        onClick={onClose}
                        className={baseClass}
                      >
                        <span className={`material-symbols-outlined text-[20px] ${isDanger ? "text-red-400" : "text-on-surface-variant"}`}>
                          {item.icon}
                        </span>
                        <span className="flex-1 text-left">{item.label}</span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[9px] font-black min-w-[18px] text-center">
                            {item.badge > 99 ? "99+" : item.badge}
                          </span>
                        )}
                        {!item.badge && !isDanger && (
                          <span className="material-symbols-outlined text-[14px] text-on-surface-variant/40">chevron_right</span>
                        )}
                      </Link>
                    );
                  }

                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleAction(item.action)}
                      className={baseClass}
                    >
                      <span className={`material-symbols-outlined text-[20px] ${isDanger ? "text-red-400" : "text-on-surface-variant"}`}>
                        {item.icon}
                      </span>
                      <span className="flex-1 text-left">{item.label}</span>
                      {!isDanger && (
                        <span className="material-symbols-outlined text-[14px] text-on-surface-variant/40">chevron_right</span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Footer */}
          <div className="px-5 py-4 text-center">
            <p className="text-[10px] text-on-surface-variant font-medium">
              CivicSaathi Governance Platform
            </p>
            <p className="text-[9px] text-on-surface-variant/50 font-medium mt-0.5">
              v2.1.0 · BBMP Municipal Administration
            </p>
          </div>
        </div>
      </div>

      {/* ── MODALS ──────────────────────────────────────────────────────── */}

      {/* 1. Send Feedback Modal */}
      {activeModal === "feedback" && (
        <div className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-surface dark:bg-slate-900 rounded-3xl border border-outline-variant/60 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/30">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-blue-500">feedback</span>
                <h3 className="text-lg font-bold text-on-surface">Send Feedback</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {feedbackSent ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <span className="material-symbols-outlined text-[28px]">check_circle</span>
                </div>
                <p className="text-base font-bold text-on-surface">Feedback Submitted</p>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Thank you for helping us improve CivicSaathi. Your feedback has been saved.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setActiveModal(null)}
                  className="w-full mt-2 bg-blue-600 text-white font-bold rounded-xl"
                >
                  Close
                </Button>
              </div>
            ) : (
              <form onSubmit={handleFeedbackSubmit} className="space-y-4" noValidate>
                {feedbackError && (
                  <div className="p-3 rounded-xl bg-red-600 text-white text-xs font-semibold flex items-center gap-2">
                    <span className="material-symbols-outlined text-[18px]">error</span>
                    <span>{feedbackError}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="fb-category" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                    Category
                  </label>
                  <Select
                    id="fb-category"
                    value={feedbackCategory}
                    onChange={(e) => setFeedbackCategory(e.target.value)}
                    className="h-10 text-body-sm rounded-xl"
                  >
                    <option value="General Feedback">General Feedback</option>
                    <option value="Bug Report">Bug Report</option>
                    <option value="Feature Request">Feature Request</option>
                    <option value="Usability">Usability & Navigation</option>
                  </Select>
                </div>

                <div>
                  <label htmlFor="fb-message" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                    Your Feedback <span className="text-error">*</span>
                  </label>
                  <textarea
                    id="fb-message"
                    rows={4}
                    value={feedbackMessage}
                    onChange={(e) => setFeedbackMessage(e.target.value)}
                    placeholder="Describe your feedback, suggestion, or experience in detail..."
                    className="w-full p-3 text-body-sm rounded-xl bg-surface-container-low border border-outline-variant/60 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    isLoading={submitFeedbackMutation.isPending}
                    disabled={submitFeedbackMutation.isPending}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl"
                  >
                    Submit Feedback
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => setActiveModal(null)}
                    disabled={submitFeedbackMutation.isPending}
                    className="rounded-xl font-semibold"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 2. Activity Log Modal */}
      {activeModal === "activity" && (
        <div className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-lg bg-surface dark:bg-slate-900 rounded-3xl border border-outline-variant/60 shadow-2xl p-6 space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/30 shrink-0">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-blue-500">history</span>
                <h3 className="text-lg font-bold text-on-surface">User Activity Log</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {activityLoading ? (
                <div className="p-4 text-center text-xs text-on-surface-variant">Loading activity records...</div>
              ) : !activities || activities.length === 0 ? (
                <div className="p-6 text-center text-xs text-on-surface-variant">No activity logs recorded yet.</div>
              ) : (
                activities.map((act) => (
                  <div key={act.logId} className="p-3.5 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-blue-600 dark:text-blue-400">{act.action}</span>
                      <span className="text-[10px] text-on-surface-variant">
                        {new Date(act.createdAt).toLocaleString("en-IN", {
                          day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
                        })}
                      </span>
                    </div>
                    {act.details && <p className="text-xs text-on-surface leading-snug">{act.details}</p>}
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 shrink-0 border-t border-outline-variant/30">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setActiveModal(null)}
                className="w-full rounded-xl font-semibold"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Role & Permissions Modal */}
      {activeModal === "permissions" && (
        <div className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-lg bg-surface dark:bg-slate-900 rounded-3xl border border-outline-variant/60 shadow-2xl p-6 space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/30 shrink-0">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-blue-500">verified_user</span>
                <h3 className="text-lg font-bold text-on-surface">Role &amp; Permissions</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {permissionsLoading ? (
                <div className="p-4 text-center text-xs text-on-surface-variant">Loading role authorization model...</div>
              ) : !permissionsData ? (
                <div className="p-4 text-center text-xs text-on-surface-variant">Role permissions unavailable.</div>
              ) : (
                <>
                  <div className="p-3 rounded-2xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200/60 flex items-center gap-2 text-xs font-bold text-blue-900 dark:text-blue-200">
                    <span className="material-symbols-outlined text-[18px] text-blue-600">badge</span>
                    <span>Role: {permissionsData.roleName}</span>
                  </div>

                  <div className="space-y-2">
                    {permissionsData.permissions.map((p) => (
                      <div key={p.permissionId} className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 flex items-start gap-3">
                        <span className={`material-symbols-outlined text-[20px] shrink-0 mt-0.5 ${p.granted ? "text-emerald-500" : "text-slate-400"}`}>
                          {p.granted ? "check_circle" : "cancel"}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-on-surface">{p.name}</p>
                          <p className="text-[11px] text-on-surface-variant mt-0.5 leading-tight">{p.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="pt-2 shrink-0 border-t border-outline-variant/30">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setActiveModal(null)}
                className="w-full rounded-xl font-semibold"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 4. About CivicSaathi Modal */}
      {activeModal === "about" && (
        <div className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-md bg-surface dark:bg-slate-900 rounded-3xl border border-outline-variant/60 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/30">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-blue-500">info</span>
                <h3 className="text-lg font-bold text-on-surface">About CivicSaathi</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <div className="space-y-3 text-xs text-on-surface-variant leading-relaxed">
              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200/60">
                <span className="material-symbols-outlined text-[32px] text-blue-600 shrink-0">account_balance</span>
                <div>
                  <h4 className="text-sm font-black text-on-surface">CivicSaathi Platform</h4>
                  <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400">Version 2.1.0 • BBMP Municipal Governance</p>
                </div>
              </div>

              <p>
                CivicSaathi is a municipal governance and complaint management platform designed to deliver transparent, SLA-backed civic issue resolution across municipal wards.
              </p>

              <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1 text-[11px]">
                <p><strong className="font-bold text-on-surface">Architecture:</strong> Microservice-ready FastAPI &amp; React UI</p>
                <p><strong className="font-bold text-on-surface">Jurisdiction:</strong> Bengaluru Municipal Region (BBMP)</p>
                <p><strong className="font-bold text-on-surface">Compliance:</strong> Data Protection &amp; Governance SLA Matrix</p>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setActiveModal(null)}
                className="w-full rounded-xl font-semibold"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
