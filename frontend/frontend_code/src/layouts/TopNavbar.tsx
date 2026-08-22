import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ROUTES } from "@/config/routes";
import { Avatar, Dropdown, DropdownItem, Badge, ThemeToggle } from "@/components/ui";
import { useUnreadNotificationCount } from "@/modules/notifications";

/** Top navigation bar — search with hotkey + theme toggle + notifications bell + user avatar */
export function TopNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Natively poll the unread notification count only when user is authenticated
  const { data: countData } = useUnreadNotificationCount({ enabled: !!user });
  const unreadCount = countData?.data?.count ?? (countData as any)?.count ?? 0;

  // Keyboard shortcut listener: Press "/" or "Cmd/Ctrl + K" to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === "/" || (e.key === "k" && (e.metaKey || e.ctrlKey))) &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <header className="h-16 flex-shrink-0 bg-surface/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-outline-variant/50 flex items-center px-4 sm:px-6 gap-4 z-40 transition-colors duration-200">
      {/* Search Bar with Keyboard Hotkey Hint */}
      <div className="flex-1 max-w-md">
        <div className="relative group">
          <span
            className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none group-focus-within:text-primary transition-colors"
            aria-hidden="true"
          >
            search
          </span>
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search complaints, work orders, or departments..."
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.currentTarget.value.trim()) {
                const query = encodeURIComponent(e.currentTarget.value.trim());
                if (user?.role === "CITIZEN") {
                  navigate(`/track?q=${query}`);
                } else {
                  navigate(`/complaints?search=${query}`);
                }
              }
            }}
            className="w-full pl-9 pr-14 py-2 text-body-sm bg-surface-container-low dark:bg-slate-800/80 border border-outline-variant/60 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all placeholder:text-on-surface-variant/50"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none hidden sm:flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold text-on-surface-variant/70 bg-surface-container dark:bg-slate-700 rounded border border-outline-variant/60 shadow-2xs">
              /
            </kbd>
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3 ml-auto">
        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Notification bell - only for authenticated users */}
        {user && (
          <div className="relative flex items-center">
            <button
              className="relative p-2.5 rounded-xl hover:bg-surface-container-high dark:hover:bg-slate-800 transition-all focus:outline-none focus:ring-2 focus:ring-primary/40 text-on-surface-variant hover:text-on-surface active:scale-95"
              onClick={() => navigate("/notifications")}
              aria-label="Notifications"
            >
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              {unreadCount > 0 && (
                <Badge
                  className="absolute -top-0.5 -right-0.5 px-1.5 py-0.5 text-[10px] font-black leading-none bg-red-700 dark:bg-red-700 text-white border border-white dark:border-slate-900 min-w-[18px] h-[18px] flex items-center justify-center rounded-full shadow-md animate-pulse z-10"
                >
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Badge>
              )}
            </button>
          </div>
        )}

        {/* User Avatar & Menu Dropdown */}
        {user && (
          <Dropdown
            trigger={
              <button className="flex items-center gap-2.5 focus:outline-none p-1 rounded-full hover:ring-2 hover:ring-primary/30 transition-all select-none">
                <Avatar name={user.fullName ?? "User"} size="sm" />
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant hidden sm:inline-block">
                  expand_more
                </span>
              </button>
            }
          >
            <div className="px-4 py-3 border-b border-outline-variant/40">
              <p className="text-body-md font-bold text-on-surface truncate">{user.fullName ?? "User"}</p>
              <p className="text-xs text-on-surface-variant truncate">{user.email ?? ""}</p>
              <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200">
                {user.role ? user.role.replace(/_/g, " ") : "Citizen"}
              </span>
            </div>
            <DropdownItem onClick={() => navigate(ROUTES.PROFILE)}>
              <span className="material-symbols-outlined text-[18px] mr-2.5 text-primary">person</span>
              My Profile
            </DropdownItem>
            <div className="border-t border-outline-variant/40 my-1" />
            <DropdownItem onClick={logout} className="text-error hover:text-error hover:bg-error-container/20">
              <span className="material-symbols-outlined text-[18px] mr-2.5">logout</span>
              Logout
            </DropdownItem>
          </Dropdown>
        )}
      </div>
    </header>
  );
}
