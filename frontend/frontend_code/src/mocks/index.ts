import { authHandlers }          from "./handlers/auth.handlers";
import { usersHandlers }         from "./handlers/users.handlers";
import { complaintsHandlers }    from "./handlers/complaints.handlers";
import { assignmentsHandlers }   from "./handlers/assignments.handlers";
import { workOrdersHandlers }    from "./handlers/work-orders.handlers";
import { departmentsHandlers }   from "./handlers/departments.handlers";
import { reportsHandlers }       from "./handlers/reports.handlers";
import { escalationsHandlers }   from "./handlers/escalations.handlers";
import { notificationsHandlers } from "./handlers/notifications.handlers";
import { profileHandlers }       from "./handlers/profile.handlers";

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
  ...profileHandlers,
];
