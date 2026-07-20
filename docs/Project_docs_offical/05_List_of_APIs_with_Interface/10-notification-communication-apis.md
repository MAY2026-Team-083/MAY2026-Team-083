# 10. Notification & Communication — APIs

See `00-README.md` for conventions.

Component purpose (§10): notify stakeholders across the complaint lifecycle. Per the HLD
(`03_HLD_Civic_Saathi.md` "Implementation note"), this component is invoked **directly** by other
components (Complaint Management, Complaint Assignment, Work Order Management, Verification &
Closure, Escalation & Policy Management) — it is one-directional and never a dependency of any
other component. Those trigger points are internal (not REST endpoints) and are cross-referenced
from each producing component's file above. The endpoints below are the citizen/staff-facing
inbox, not the trigger mechanism.

**Traces to (component-level):** LLD `Notification` · ERD `notifications`

---

## GET /notifications

List the caller's own notifications.

**Auth:** any authenticated role (always scoped to `recipient_user_id = caller`)

**Query params:** `isRead` (boolean) · `eventType` (NotificationType) · `page` · `pageSize`

**Response — 200:**
```json
{
  "data": [
    {
      "notificationId": 1201, "complaintId": 501, "eventType": "COMPLAINT_ASSIGNED",
      "channel": "IN_APP", "message": "string", "isRead": false, "sentAt": "ISO-8601"
    }
  ],
  "meta": { "page": 1, "pageSize": 20, "totalItems": 4, "totalPages": 1 }
}
```

**Traces to:** LLD `Notification`, `Notification --> User : recipient` · ERD `notifications`

---

## GET /notifications/{notificationId}

**Auth:** the recipient only

**Response — 200:** same shape as one item above

**Errors:** `403` not the recipient

**Traces to:** LLD `Notification` · ERD `notifications`

---

## PATCH /notifications/{notificationId}/read

Mark a single notification read (`Notification.markAsRead()`).

**Auth:** the recipient only

**Response — 204:** no body

**Traces to:** LLD `Notification.markAsRead()` · ERD `notifications.is_read`

---

## PATCH /notifications/read-all

Mark all of the caller's unread notifications as read.

**Auth:** any authenticated role

**Response — 204:** no body

**Traces to:** LLD `Notification.markAsRead()` · ERD `notifications.is_read`

---

## Internal trigger reference (not a public endpoint)

For traceability, every event that produces a `Notification` row and the component that triggers
it:

| `event_type` | Triggering component | Endpoint |
|---|---|---|
| `COMPLAINT_SUBMITTED` | Complaint Management | `POST /complaints` |
| `COMPLAINT_ASSIGNED` | Complaint Assignment | `POST /complaints/{id}/assignments` |
| `WORK_ORDER_CREATED` | Work Order Management | `POST /assignments/{id}/work-orders` |
| `PROGRESS_UPDATED` | Work Order Management | `PATCH /work-orders/{id}` |
| `COMPLAINT_VERIFIED` | Verification & Closure | `POST /work-orders/{id}/verify` |
| `COMPLAINT_CLOSED` | Verification & Closure | `POST /complaints/{id}/close` |
| `ESCALATION_GENERATED` | Escalation & Policy Management | `SLAPolicy.checkOverdue()` / `checkRecurrence()` (scheduled job, see [12-escalation-policy-management-apis.md](12-escalation-policy-management-apis.md)) |

Delivery `channel` (`EMAIL`/`SMS`/`PUSH`/`IN_APP`) is chosen per-notification independent of
`event_type` — see `00-enums.md`'s `NotificationChannel` note.
