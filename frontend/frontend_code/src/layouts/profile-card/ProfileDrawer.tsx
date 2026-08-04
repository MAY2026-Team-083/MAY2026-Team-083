// ─────────────────────────────────────────────────────────────────────────────
// ProfileDrawer — Full right-side slide-over panel with all profile details
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useNotificationContext } from "@/context/NotificationContext";
import { ROUTES } from "@/config/routes";
import {
  PRESENCE_CONFIG,
  ROLE_BADGE,
  getRoleStats,
  getMenuSections,
  type UserPresenceStatus,
} from "./types";
import { ProfileAvatar } from "./ProfileAvatar";

interface ProfileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const STATUS_OPTIONS: UserPresenceStatus[] = ["available", "busy", "away", "offline", "invisible"];

const THEME_OPTIONS: { value: string; icon: string; label: string }[] = [
  { value: "dark",   icon: "dark_mode",     label: "Dark"   },
  { value: "light",  icon: "light_mode",    label: "Light"  },
  { value: "system", icon: "settings_brightness", label: "System" },
];

function useCurrentTheme() {
  const [theme, setTheme] = useState<string>(() => localStorage.getItem("civicsaathi_theme") ?? "dark");
  function change(t: string) {
    setTheme(t);
    localStorage.setItem("civicsaathi_theme", t);
    // Apply class to <html> element
    const root = document.documentElement;
    root.classList.remove("dark", "light");
    if (t !== "system") root.classList.add(t);
  }
  return { theme, change };
}

export function ProfileDrawer({ isOpen, onClose }: ProfileDrawerProps) {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotificationContext();
  const navigate = useNavigate();
  const { theme, change: setTheme } = useCurrentTheme();
  const overlayRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const [presence, setPresence] = useState<UserPresenceStatus>("available");

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  // Trap focus in drawer
  useEffect(() => {
    if (isOpen) {
      drawerRef.current?.focus();
    }
  }, [isOpen]);

  if (!user) return null;

  const roleBadge = ROLE_BADGE[user.role] ?? ROLE_BADGE.CITIZEN;
  const stats = getRoleStats(user.role);
  const menuSections = getMenuSections(user.role, unreadCount);

  function handleAction(action?: string) {
    if (action === "logout") {
      onClose();
      logout();
      navigate(ROUTES.LOGIN);
      toast.success("Signed out successfully.");
    } else if (action === "appearance") {
      toast.info("Appearance settings coming soon.");
    } else if (action === "language") {
      toast.info("Language settings coming soon.");
    } else if (action === "shortcuts") {
      toast.info("Press ? to view keyboard shortcuts.");
    } else if (action === "help") {
      toast.info("Help Center: docs.civicsaathi.gov");
    } else if (action === "feedback") {
      toast.info("Feedback form coming soon.");
    } else if (action === "about") {
      toast.info("CivicSaathi v2.1 — Governance at Scale");
    }
  }

  const lastLoginTime = new Date().toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });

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
            className="w-8 h-8 rounded-lg flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* ── Scrollable Body ────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto no-scrollbar">

          {/* Profile Hero */}
          <div className="relative bg-gradient-to-br from-blue-600/15 via-indigo-600/10 to-purple-600/5 px-5 pt-6 pb-5 border-b border-outline-variant/30">
            {/* Background decoration */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl pointer-events-none" />

            <div className="flex items-start gap-4 relative">
              {/* Avatar */}
              <ProfileAvatar
                fullName={user.fullName || ""}
                avatarUrl={user.avatarUrl}
                size="lg"
                presence={presence}
                showPresence
              />

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-black text-on-surface truncate leading-tight">
                    {user.fullName}
                  </h3>
                  {/* Verified badge */}
                  <span
                    className="material-symbols-outlined text-blue-400 text-[18px]"
                    title="Verified Government Account"
                    aria-label="Verified account"
                  >
                    verified
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant font-medium mt-0.5">{user.email}</p>

                {/* Role badge */}
                <span className={`inline-flex items-center gap-1 mt-2 px-2.5 py-1 rounded-full border text-[10px] font-black ${roleBadge.color} ${roleBadge.bg} ${roleBadge.border}`}>
                  <span className="material-symbols-outlined text-[11px]">badge</span>
                  {roleBadge.label}
                </span>
              </div>
            </div>

            {/* Meta info row */}
            <div className="mt-4 grid grid-cols-2 gap-2 text-[10px] font-medium text-on-surface-variant">
              {user.ward && (
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[13px]">location_on</span>
                  {user.ward}
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[13px]">schedule</span>
                Last login {lastLoginTime}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[13px]">person</span>
                ID #{user.userId}
              </div>
            </div>
          </div>

          {/* ── Presence Status ────────────────────────────────────────── */}
          <div className="px-5 py-4 border-b border-outline-variant/30">
            <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest mb-2.5">
              Status
            </p>
            <div className="flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((s) => {
                const cfg = PRESENCE_CONFIG[s];
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={presence === s}
                    onClick={() => setPresence(s)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                      presence === s
                        ? `border-current ${cfg.color} bg-surface-container-low shadow-sm`
                        : "border-outline-variant/40 text-on-surface-variant hover:text-on-surface hover:border-outline-variant"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Role-Specific Quick Stats ──────────────────────────────── */}
          <div className="px-5 py-4 border-b border-outline-variant/30">
            <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest mb-2.5">
              Quick Stats
            </p>
            <div className="grid grid-cols-2 gap-3">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="bg-surface-container-low rounded-2xl border border-outline-variant/40 p-3 flex items-center gap-2.5"
                >
                  <span className={`material-symbols-outlined text-[20px] ${stat.color}`}>
                    {stat.icon}
                  </span>
                  <div>
                    <p className="text-sm font-black text-on-surface leading-tight">{stat.value}</p>
                    <p className="text-[10px] text-on-surface-variant font-medium">{stat.label}</p>
                  </div>
                </div>
              ))}
            </div>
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
                  className={`flex-1 flex flex-col items-center gap-1.5 py-2.5 rounded-xl border text-xs font-bold transition-all ${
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
                  const baseClass = `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all ${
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

          {/* ── Footer ────────────────────────────────────────────────── */}
          <div className="px-5 py-4 text-center">
            <p className="text-[10px] text-on-surface-variant font-medium">
              CivicSaathi Governance Platform
            </p>
            <p className="text-[9px] text-on-surface-variant/50 font-medium mt-0.5">
              v2.1.0 · {new Date().getFullYear()} · BBMP
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
