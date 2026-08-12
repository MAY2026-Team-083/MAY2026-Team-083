// Role-based navigation config — the SINGLE place that defines sidebar items per role.
// AppSidebar.tsx reads the user's role from AuthContext and renders NAV_CONFIG[role].

import { UserRole } from "@/types/enums";
import { ROUTES } from "./routes";

export interface NavItem {
  label:   string;
  icon:    string;          // Material Symbol Outlined icon name ONLY
  to:      string;
  badge?:  "notifications"; // shows unread count from NotificationContext
}

export const NAV_CONFIG: Record<UserRole, NavItem[]> = {
  [UserRole.CITIZEN]: [
    { label: "Dashboard",       icon: "dashboard",       to: ROUTES.CITIZEN_DASHBOARD },
    { label: "My Complaints",   icon: "list_alt",        to: ROUTES.COMPLAINT_LIST },
    { label: "Track Complaint", icon: "travel_explore",  to: ROUTES.TRACK_COMPLAINT },
    { label: "Notifications",   icon: "notifications",   to: ROUTES.NOTIFICATIONS, badge: "notifications" },
    { label: "Profile",         icon: "person",          to: ROUTES.PROFILE },
  ],

  [UserRole.DEPARTMENT_OFFICER]: [
    { label: "Dashboard",    icon: "dashboard",    to: ROUTES.OFFICER_DASHBOARD },
    { label: "Complaints",   icon: "list_alt",     to: ROUTES.COMPLAINT_LIST },
    { label: "Work Orders",  icon: "construction", to: ROUTES.WORK_ORDER_LIST },
    { label: "Tenders",      icon: "gavel",        to: ROUTES.TENDERS },
    { label: "Projects",     icon: "account_tree", to: ROUTES.PROJECTS },
    { label: "Notifications",icon: "notifications",to: ROUTES.NOTIFICATIONS, badge: "notifications" },
    { label: "Profile",      icon: "person",       to: ROUTES.PROFILE },
  ],

  [UserRole.EXECUTION_PROVIDER]: [
    { label: "Dashboard",        icon: "dashboard",     to: ROUTES.EXEC_DASHBOARD },
    { label: "Work Orders",      icon: "handyman",      to: ROUTES.WORK_ORDER_LIST },
    { label: "Assigned Projects",icon: "domain",        to: ROUTES.PROJECTS },
    { label: "Tenders",          icon: "gavel",         to: ROUTES.TENDERS },
    { label: "Notifications",    icon: "notifications", to: ROUTES.NOTIFICATIONS, badge: "notifications" },
    { label: "Profile",          icon: "person",        to: ROUTES.PROFILE },
  ],

  [UserRole.GOVERNMENT_ANALYST]: [
    { label: "Analytics",    icon: "analytics",      to: ROUTES.ANALYTICS },
    { label: "Complaints",   icon: "list_alt",       to: ROUTES.COMPLAINT_LIST },
    { label: "Departments",  icon: "corporate_fare", to: ROUTES.DEPARTMENTS },
    { label: "Reports",      icon: "summarize",      to: ROUTES.REPORTS },
    { label: "Escalations",  icon: "warning",        to: ROUTES.ESCALATIONS },
    { label: "SLA Policies", icon: "policy",         to: ROUTES.SLA_POLICIES },
    { label: "Tenders",      icon: "gavel",          to: ROUTES.TENDERS },
    { label: "Projects",     icon: "account_tree",   to: ROUTES.PROJECTS },
    { label: "Notifications",icon: "notifications",  to: ROUTES.NOTIFICATIONS, badge: "notifications" },
    { label: "Profile",      icon: "person",         to: ROUTES.PROFILE },
  ],

  [UserRole.ADMIN]: [
    { label: "Dashboard",    icon: "dashboard",     to: ROUTES.CITIZEN_DASHBOARD },
    { label: "Notifications",icon: "notifications", to: ROUTES.NOTIFICATIONS, badge: "notifications" },
    { label: "Profile",      icon: "person",        to: ROUTES.PROFILE },
  ],
};
