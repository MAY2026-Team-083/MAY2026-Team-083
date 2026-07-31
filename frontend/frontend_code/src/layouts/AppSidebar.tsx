import { useState, useEffect } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useNotificationContext } from "@/context/NotificationContext";
import { NAV_CONFIG } from "@/config/navigation";
import { ROUTES } from "@/config/routes";
import { UserRole } from "@/types/enums";
import { cn } from "@/lib/utils";
import { SidebarProfileCard } from "./profile-card/SidebarProfileCard";

/** Role-aware collapsible sidebar with floating circular toggle button. */
export function AppSidebar() {
  const { user } = useAuth();
  const { unreadCount } = useNotificationContext();

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    return localStorage.getItem("sidebar_collapsed") === "true";
  });

  useEffect(() => {
    localStorage.setItem("sidebar_collapsed", String(isCollapsed));
  }, [isCollapsed]);

  if (!user) return null;

  const roleKey = (user.role ? user.role.toUpperCase() : "CITIZEN") as UserRole;
  const navItems = NAV_CONFIG[roleKey] ?? NAV_CONFIG[UserRole.CITIZEN] ?? [];
  const dashboardTarget = roleKey === UserRole.GOVERNMENT_ANALYST ? ROUTES.ANALYTICS : "/dashboard";

  return (
    <aside
      className={cn(
        "flex-shrink-0 bg-surface-container-lowest dark:bg-slate-900/90 border-r border-outline-variant/50 flex flex-col h-full transition-all duration-300 ease-in-out relative z-40 select-none",
        isCollapsed ? "w-[76px]" : "w-64"
      )}
    >
      {/* ── Floating Circular Edge Toggle Button ─────────────────────────────── */}
      <button
        type="button"
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -right-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/30 flex items-center justify-center z-50 transition-all duration-300 hover:scale-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-400 border-2 border-surface dark:border-slate-900 cursor-pointer"
        title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        aria-label={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
      >
        <span className="material-symbols-outlined text-[22px] transition-transform duration-300">
          {isCollapsed ? "chevron_right" : "chevron_left"}
        </span>
      </button>

      {/* ── Logo Header ───────────────────────────────────────────────────────── */}
      <Link
        to={dashboardTarget}
        className={cn(
          "py-4 border-b border-outline-variant/40 flex items-center gap-3 hover:bg-surface-container/40 dark:hover:bg-slate-800/50 transition-all group",
          isCollapsed ? "px-4 justify-center" : "px-6"
        )}
        title="CivicSaathi Governance Portal"
      >
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-bold shadow-md group-hover:scale-105 transition-transform shrink-0">
          <span className="material-symbols-outlined text-[22px]">account_balance</span>
        </div>
        {!isCollapsed && (
          <div className="overflow-hidden whitespace-nowrap">
            <span className="text-title-md text-on-surface font-black tracking-tight block leading-none">
              CivicSaathi
            </span>
            <span className="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 tracking-widest uppercase mt-0.5 block">
              GOVERNANCE PORTAL
            </span>
          </div>
        )}
      </Link>

      {/* ── Navigation Items ──────────────────────────────────────────────────── */}
      <nav
        aria-label="Main navigation"
        className={cn("flex-1 overflow-y-auto py-4 space-y-1.5 no-scrollbar", isCollapsed ? "px-2" : "px-3.5")}
      >
        {!isCollapsed && (
          <div className="px-3 pb-2 text-[10px] font-extrabold uppercase tracking-wider text-on-surface-variant/70">
            Navigation
          </div>
        )}
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                "flex items-center h-12 rounded-xl text-[15px] font-bold transition-all duration-200 select-none relative group/item",
                isCollapsed ? "justify-center px-0 w-12 mx-auto" : "gap-3 px-4",
                isActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                  : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container/60 dark:hover:bg-slate-800/70"
              )
            }
          >
            {({ isActive }) => (
              <>
                <div className="w-5 h-5 flex items-center justify-center shrink-0">
                  <span
                    className={cn(
                      "material-symbols-outlined text-[20px] transition-transform duration-200 group-hover/item:scale-110",
                      isActive ? "text-white" : "text-on-surface-variant group-hover/item:text-primary"
                    )}
                  >
                    {item.icon}
                  </span>
                </div>

                {!isCollapsed && (
                  <span className="flex-1 truncate font-extrabold">{item.label}</span>
                )}

                {/* Notification badge */}
                {item.badge === "notifications" && unreadCount > 0 && (
                  <span
                    className={cn(
                      "bg-red-500 text-white font-black rounded-full shadow-xs animate-pulse flex items-center justify-center",
                      isCollapsed
                        ? "absolute -top-1 -right-1 w-4 h-4 text-[9px]"
                        : "ml-auto text-[10px] px-2 py-0.5"
                    )}
                  >
                    {isCollapsed
                      ? unreadCount > 9 ? "9+" : unreadCount
                      : unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* ── Interactive User Profile Card ─────────────────────────────────────── */}
      <div
        className={cn(
          "border-t border-outline-variant/40 bg-surface-container-low/50 dark:bg-slate-800/40 relative",
          isCollapsed ? "p-2" : "p-4"
        )}
      >
        <SidebarProfileCard isCollapsed={isCollapsed} />
      </div>
    </aside>
  );
}
