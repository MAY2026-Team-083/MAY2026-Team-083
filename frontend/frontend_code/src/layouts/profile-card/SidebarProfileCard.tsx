// ─────────────────────────────────────────────────────────────────────────────
// SidebarProfileCard — Expanded and collapsed states
// Clicking anywhere opens the ProfileDrawer
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/context/AuthContext";
import { useNotificationContext } from "@/context/NotificationContext";
import {
  PRESENCE_CONFIG,
  ROLE_BADGE,
  ROLE_LABEL,
  type UserPresenceStatus,
} from "./types";
import { ProfileAvatar } from "./ProfileAvatar";
import { ProfileDrawer } from "./ProfileDrawer";

interface SidebarProfileCardProps {
  isCollapsed: boolean;
}

export function SidebarProfileCard({ isCollapsed }: SidebarProfileCardProps) {
  const { user } = useAuth();
  const { unreadCount } = useNotificationContext();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [presence] = useState<UserPresenceStatus>("available");
  const [showTooltip, setShowTooltip] = useState(false);
  const cardRef = useRef<HTMLButtonElement>(null);

  // Close drawer on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && drawerOpen) setDrawerOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  if (!user) return null;

  const roleBadge = ROLE_BADGE[user.role] ?? ROLE_BADGE.CITIZEN;
  const roleLabel  = ROLE_LABEL[user.role] ?? "User";
  const presenceCfg = PRESENCE_CONFIG[presence];

  return (
    <>
      {/* ── Profile Card Trigger ──────────────────────────────────────────── */}
      <button
        ref={cardRef}
        type="button"
        onClick={() => setDrawerOpen(true)}
        onMouseEnter={() => isCollapsed && setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        aria-label="Open user profile panel"
        aria-haspopup="dialog"
        aria-expanded={drawerOpen}
        className={`
          group relative w-full text-left rounded-2xl border border-outline-variant/40
          bg-surface dark:bg-slate-800
          shadow-sm cursor-pointer
          transition-all duration-200 ease-out
          hover:-translate-y-0.5
          hover:shadow-md hover:shadow-blue-500/10
          hover:border-blue-500/40
          focus:outline-none focus:ring-2 focus:ring-blue-500/50
          ${isCollapsed ? "p-2 flex justify-center" : "p-3 flex items-center gap-3"}
        `}
      >
        {/* Avatar */}
        <ProfileAvatar
          fullName={user.fullName || ""}
          avatarUrl={user.avatarUrl}
          size={isCollapsed ? "sm" : "md"}
          presence={presence}
          showPresence
        />

        {/* Expanded state: user info */}
        {!isCollapsed && (
          <div className="flex-1 min-w-0">
            {/* Name + verified */}
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm font-extrabold text-on-surface truncate leading-tight max-w-[110px]">
                {user.fullName}
              </span>
              <span
                className="material-symbols-outlined text-blue-400 shrink-0"
                style={{ fontSize: "14px" }}
                title="Verified"
              >
                verified
              </span>
            </div>

            {/* Role label */}
            <span className={`inline-flex items-center text-[10px] font-black capitalize tracking-wide ${roleBadge.color}`}>
              {roleLabel}
            </span>

            {/* Presence */}
            <div className={`flex items-center gap-1 mt-0.5 ${presenceCfg.color}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${presenceCfg.dot}`} />
              <span className="text-[10px] font-bold">{presenceCfg.label}</span>
            </div>
          </div>
        )}

        {/* Expanded: open indicator + notification count */}
        {!isCollapsed && (
          <div className="flex flex-col items-center gap-1 shrink-0">
            {unreadCount > 0 && (
              <span className="w-4 h-4 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
            <span className="material-symbols-outlined text-on-surface-variant/40 group-hover:text-blue-400 transition-colors text-[16px]">
              open_in_full
            </span>
          </div>
        )}

        {/* Collapsed: notification badge */}
        {isCollapsed && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-black rounded-full flex items-center justify-center ring-2 ring-surface">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}

        {/* Border glow on hover */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-blue-500/0 group-hover:ring-blue-500/20 transition-all duration-200"
        />
      </button>

      {/* ── Collapsed: Floating Tooltip Popup ─────────────────────────────── */}
      {isCollapsed && showTooltip && !drawerOpen && (
        <div
          role="tooltip"
          aria-live="polite"
          className="absolute left-[84px] bottom-4 z-50 min-w-[200px] bg-surface border border-outline-variant/60 rounded-2xl shadow-2xl p-4 pointer-events-none"
          style={{ transform: "translateY(0)" }}
        >
          {/* Arrow */}
          <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 w-0 h-0 border-r-[8px] border-r-surface border-y-[6px] border-y-transparent" />

          <div className="flex items-start gap-3">
            <ProfileAvatar
              fullName={user.fullName || ""}
              avatarUrl={user.avatarUrl}
              size="md"
              presence={presence}
            />
            <div>
              <p className="text-sm font-black text-on-surface leading-tight">{user.fullName}</p>
              <p className="text-[10px] text-on-surface-variant font-medium mt-0.5">{user.email}</p>
              <span className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full border text-[9px] font-black ${roleBadge.color} ${roleBadge.bg} ${roleBadge.border}`}>
                {roleBadge.label}
              </span>
            </div>
          </div>
          <p className="text-[10px] text-on-surface-variant font-medium mt-2.5 pt-2 border-t border-outline-variant/30 text-center">
            Click to open profile panel
          </p>
        </div>
      )}

      {/* ── Profile Drawer (portal) ────────────────────────────────────────── */}
      {createPortal(
        <ProfileDrawer
          isOpen={drawerOpen}
          onClose={() => {
            setDrawerOpen(false);
            cardRef.current?.focus();
          }}
        />,
        document.body
      )}
    </>
  );
}
