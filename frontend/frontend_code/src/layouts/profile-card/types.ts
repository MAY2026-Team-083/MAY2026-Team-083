// ─────────────────────────────────────────────────────────────────────────────
// Sidebar Profile Card Types & Constants
// ─────────────────────────────────────────────────────────────────────────────
import { UserRole } from "@/types/enums";

export type UserPresenceStatus = "available" | "busy" | "away" | "offline" | "invisible";

export interface SidebarProfileStats {
  label: string;
  value: string | number;
  icon: string;
  color: string;
}

export interface ProfileQuickAction {
  label: string;
  icon: string;
  to?: string;
  action?: string;
  danger?: boolean;
  badge?: number;
}

export interface ProfileMenuSection {
  heading?: string;
  items: ProfileQuickAction[];
}

/** Maps UserRole → human-readable display label */
export const ROLE_LABEL: Record<string, string> = {
  [UserRole.CITIZEN]:            "Citizen",
  [UserRole.DEPARTMENT_OFFICER]: "Department Officer",
  [UserRole.EXECUTION_PROVIDER]: "Execution Provider",
  [UserRole.GOVERNMENT_ANALYST]: "Government Analyst",
};

/** Role badge config */
export const ROLE_BADGE: Record<string, { label: string; color: string; bg: string; border: string }> = {
  [UserRole.CITIZEN]: {
    label:  "Citizen",
    color:  "text-blue-400",
    bg:     "bg-blue-500/10",
    border: "border-blue-500/30",
  },
  [UserRole.DEPARTMENT_OFFICER]: {
    label:  "Officer",
    color:  "text-emerald-400",
    bg:     "bg-emerald-500/10",
    border: "border-emerald-500/30",
  },
  [UserRole.EXECUTION_PROVIDER]: {
    label:  "Contractor",
    color:  "text-amber-400",
    bg:     "bg-amber-500/10",
    border: "border-amber-500/30",
  },
  [UserRole.GOVERNMENT_ANALYST]: {
    label:  "Analyst",
    color:  "text-purple-400",
    bg:     "bg-purple-500/10",
    border: "border-purple-500/30",
  },
};

/** Presence status config */
export const PRESENCE_CONFIG: Record<UserPresenceStatus, { label: string; color: string; dot: string }> = {
  available:  { label: "Available",  color: "text-emerald-400", dot: "bg-emerald-500" },
  busy:       { label: "Busy",       color: "text-red-400",     dot: "bg-red-500"     },
  away:       { label: "Away",       color: "text-amber-400",   dot: "bg-amber-500"   },
  offline:    { label: "Offline",    color: "text-slate-500",   dot: "bg-slate-500"   },
  invisible:  { label: "Invisible",  color: "text-slate-400",   dot: "bg-slate-400"   },
};

/** Role-specific quick stats */
export function getRoleStats(role: string): SidebarProfileStats[] {
  switch (role) {
    case UserRole.DEPARTMENT_OFFICER:
      return [
        { label: "Assigned",     value: 24, icon: "assignment",   color: "text-blue-400"   },
        { label: "Resolved",     value: 12, icon: "check_circle", color: "text-emerald-400"},
        { label: "Pending",      value: 7,  icon: "pending",      color: "text-amber-400"  },
        { label: "Avg. Days",    value: "3.2d", icon: "timer",    color: "text-purple-400" },
      ];
    case UserRole.EXECUTION_PROVIDER:
      return [
        { label: "Active",       value: 8,  icon: "construction", color: "text-blue-400"   },
        { label: "Work Orders",  value: 31, icon: "work",         color: "text-emerald-400"},
        { label: "SLA Score",    value: "94%",icon: "policy",     color: "text-amber-400"  },
        { label: "Rating",       value: "4.7★", icon: "star",     color: "text-yellow-400" },
      ];
    case UserRole.GOVERNMENT_ANALYST:
      return [
        { label: "Reports",      value: 18, icon: "description",  color: "text-blue-400"   },
        { label: "Dashboards",   value: 4,  icon: "dashboard",    color: "text-purple-400" },
        { label: "Alerts",       value: 2,  icon: "warning",      color: "text-amber-400"  },
        { label: "Queries",      value: 96, icon: "query_stats",  color: "text-emerald-400"},
      ];
    case UserRole.CITIZEN:
    default:
      return [
        { label: "Submitted",    value: 6,  icon: "report",       color: "text-blue-400"   },
        { label: "Resolved",     value: 4,  icon: "check_circle", color: "text-emerald-400"},
        { label: "Pending",      value: 2,  icon: "pending",      color: "text-amber-400"  },
        { label: "Avg. Days",    value: "5.8d", icon: "timer",    color: "text-purple-400" },
      ];
  }
}

/** Full profile menu sections */
export function getMenuSections(role: string, notifCount: number): ProfileMenuSection[] {
  const isAnalyst = role === UserRole.GOVERNMENT_ANALYST;
  const isOfficer = role === UserRole.DEPARTMENT_OFFICER;

  return [
    {
      items: [
        { label: "My Profile",      icon: "account_circle",  to: "/profile"     },
        { label: "Edit Profile",    icon: "edit",            to: "/profile"     },
        { label: "Notifications",   icon: "notifications",   to: "/notifications", badge: notifCount > 0 ? notifCount : undefined },
      ],
    },
    {
      heading: "Preferences",
      items: [
        { label: "Account Settings", icon: "settings",       to: "/profile"     },
        { label: "Appearance",        icon: "palette",        action: "appearance"},
        { label: "Language",          icon: "translate",      action: "language" },
        { label: "Accessibility",     icon: "accessibility",  action: "a11y"     },
        { label: "Keyboard Shortcuts",icon: "keyboard",       action: "shortcuts"},
      ],
    },
    {
      heading: "Activity",
      items: [
        { label: "Activity Log",      icon: "history",        to: "/profile"     },
        { label: "Role & Permissions",icon: "verified_user",  to: "/profile"     },
        ...(isAnalyst || isOfficer
          ? [{ label: "API Keys",     icon: "key",            to: "/profile"     }]
          : []),
      ],
    },
    {
      heading: "Help",
      items: [
        { label: "Help Center",        icon: "help",           action: "help"    },
        { label: "Send Feedback",      icon: "feedback",       action: "feedback"},
        { label: "About CivicSaathi",  icon: "info",           action: "about"   },
      ],
    },
    {
      items: [
        { label: "Sign Out", icon: "logout", action: "logout", danger: true },
      ],
    },
  ];
}
