import { useAuth } from "@/context/AuthContext";
import { getInitials } from "@/lib/utils";

/** Top navigation bar — search + notifications bell + user avatar */
export function TopNavbar() {
  const { user, logout } = useAuth();

  return (
    <header className="h-14 flex-shrink-0 bg-surface-container-lowest border-b border-outline-variant flex items-center px-6 gap-4">
      {/* Search */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <span className="material-symbols-outlined icon-md absolute left-2.5 top-1/2 -translate-y-1/2 text-outline">search</span>
          <input
            type="text"
            placeholder="Search complaints…"
            className="w-full pl-9 pr-4 py-1.5 text-body-sm bg-surface-container border border-outline-variant rounded-DEFAULT focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
          />
        </div>
      </div>

      {/* Notification bell */}
      <button className="relative p-1.5 rounded-DEFAULT hover:bg-surface-container-high transition-colors" aria-label="Notifications">
        <span className="material-symbols-outlined icon-lg text-on-surface-variant">notifications</span>
      </button>

      {/* User avatar */}
      {user && (
        <button
          onClick={logout}
          className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-on-primary text-label-md font-bold hover:bg-primary-container transition-colors"
          title={`${user.fullName} — click to logout`}
        >
          {getInitials(user.fullName)}
        </button>
      )}
    </header>
  );
}
