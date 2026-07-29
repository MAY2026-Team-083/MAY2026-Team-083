import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ROUTES } from "@/config/routes";
import { Avatar, Dropdown, DropdownItem, Badge, ThemeToggle } from "@/components/ui";
import { useUnreadNotificationCount } from "@/modules/notifications";

/** Top navigation bar — search + theme toggle + notifications bell + user avatar */
export function TopNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  // Natively poll the unread notification count only when user is authenticated
  const { data: countData } = useUnreadNotificationCount({ enabled: !!user });
  const unreadCount = countData?.data?.count ?? (countData as any)?.count ?? 0;

  return (
    <header className="h-14 flex-shrink-0 bg-surface-container-lowest border-b border-outline-variant flex items-center px-6 gap-4">
      {/* Search */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <span className="material-symbols-outlined icon-md absolute left-2.5 top-1/2 -translate-y-1/2 text-outline">search</span>
          <input
            type="text"
            placeholder="Search complaints…"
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
            className="w-full pl-9 pr-4 py-1.5 text-body-sm bg-surface-container border border-outline-variant rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
          />
        </div>
      </div>

      {/* Theme Toggle */}
      <ThemeToggle />

      {/* Notification bell - only for authenticated users */}
      {user && (
        <div className="relative flex items-center">
          <button 
            className="relative p-2 rounded-full hover:bg-surface-container-high transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
            onClick={() => navigate("/notifications")}
            aria-label="Notifications"
          >
            <span className="material-symbols-outlined text-[24px] text-on-surface-variant">notifications</span>
            {unreadCount > 0 && (
              <Badge 
                variant="danger" 
                className="absolute top-0 right-0 px-1.5 py-0.5 text-[10px] min-w-[18px] h-[18px] flex items-center justify-center rounded-full translate-x-1/4 -translate-y-1/4"
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </Badge>
            )}
          </button>
        </div>
      )}

      {/* User avatar & dropdown */}
      {user && (
        <Dropdown 
          trigger={
            <button className="flex items-center gap-2 focus:outline-none rounded-full ring-offset-2 focus-visible:ring-2 focus-visible:ring-primary">
              <Avatar name={user.fullName ?? "User"} size="sm" />
            </button>
          }
        >
          <div className="px-4 py-3 border-b border-outline-variant">
            <p className="text-body-md font-medium text-on-surface truncate">{user.fullName ?? "User"}</p>
            <p className="text-label-sm text-on-surface-variant truncate">{user.email ?? ""}</p>
          </div>
          <DropdownItem onClick={() => navigate(ROUTES.PROFILE)}>
            <span className="material-symbols-outlined text-[18px] mr-2 align-text-bottom">person</span>
            My Profile
          </DropdownItem>
          <div className="border-t border-outline-variant my-1"></div>
          <DropdownItem onClick={logout} className="text-error hover:text-error hover:bg-error-container/20">
            <span className="material-symbols-outlined text-[18px] mr-2 align-text-bottom">logout</span>
            Logout
          </DropdownItem>
        </Dropdown>
      )}
    </header>
  );
}
