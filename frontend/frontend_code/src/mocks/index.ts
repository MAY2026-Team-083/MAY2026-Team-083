/* -------------------------------------------------------------------------
 * Mock API handlers – combine the complete set from the feature branch
 * with the existing dev imports. All handlers are exported in a single
 * `handlers` array for MSW to register.
 * ----------------------------------------------------------------------- */
import { authHandlers }          from "./handlers/auth.handlers";
import { usersHandlers }         from "./handlers/users.handlers";
import { complaintsHandlers }    from "./handlers/complaints.handlers";
import { assignmentsHandlers }   from "./handlers/assignments.handlers";
import { workOrdersHandlers }    from "./handlers/work-orders.handlers";
import { departmentsHandlers }   from "./handlers/departments.handlers";
import { reportsHandlers }       from "./handlers/reports.handlers";
import { escalationsHandlers }   from "./handlers/escalations.handlers";
import { notificationsHandlers } from "./handlers/notifications.handlers";
import { dashboardHandlers }     from "./handlers/dashboard.handlers";
import { analyticsHandlers }     from "./handlers/analytics.handlers";
import { profileHandlers }       from "./handlers/profile.handlers";
import { tendersHandlers }       from "./handlers/tenders.handlers";
import { projectsHandlers }      from "./handlers/projects.handlers";

/* -------------------------------------------------------------------------
 * Export a single array containing **all** mock handlers.
 * ----------------------------------------------------------------------- */
export const handlers = [
  ...authHandlers,
  ...usersHandlers,
  ...complaintsHandlers,
  ...assignmentsHandlers,
  ...workOrdersHandlers,
  ...departmentsHandlers,
  ...reportsHandlers,
  ...escalationsHandlers,
  ...notificationsHandlers,
  ...dashboardHandlers,
  ...analyticsHandlers,
  ...profileHandlers,
  ...tendersHandlers,
  ...projectsHandlers,
];