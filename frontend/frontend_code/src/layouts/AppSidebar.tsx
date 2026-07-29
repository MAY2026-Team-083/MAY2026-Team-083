import { NavLink } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { NAV_CONFIG } from "@/config/navigation";
import { cn } from "@/lib/utils";

/** Role-aware sidebar — reads NAV_CONFIG[user.role]. ONE component for ALL 4 roles. */
export function AppSidebar() {
  const { user } = useAuth();
  if (!user) return null;

  const navItems = user.role ? (NAV_CONFIG[user.role] ?? []) : [];

  return (
    <aside className="w-60 flex-shrink-0 bg-surface-container-low border-r border-outline-variant flex flex-col">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-outline-variant">
        <span className="text-title-md text-primary font-bold tracking-tight">CivicSaathi</span>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2 rounded-DEFAULT text-body-sm font-medium transition-colors",
                isActive
                  ? "bg-primary-container text-on-primary font-semibold"
                  : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              )
            }
          >
            <span className="material-symbols-outlined icon-md">{item.icon}</span>
            <span className="flex-1">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User footer */}
      <div className="px-4 py-3 border-t border-outline-variant">
        <p className="text-label-md text-on-surface-variant truncate">{user.fullName ?? "User"}</p>
        <p className="text-label-md text-outline mt-0.5 capitalize">{user.role ? user.role.toLowerCase().replace(/_/g, " ") : ""}</p>
      </div>
    </aside>
  );
}
