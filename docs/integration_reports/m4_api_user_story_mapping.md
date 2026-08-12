# CivicSaathi — Milestone 4 API to User Story Mapping

This document provides a detailed mapping of the 10 true-new APIs introduced in Milestone 4 to the authoritative user stories defined in the Milestone 1 Deliverables document.

> [!NOTE]
> User-story IDs and wording are derived from Milestone 1 Deliverables.
> Milestone 4 API implementation details are mapped to the closest supported user stories; APIs providing technical/supporting functionality are not treated as new user stories.

---

## API to User Story Mapping Table

| API | Method | Milestone 4 Classification | Primary User Story | Supporting Story | Stakeholder | Purpose | Frontend Status | Documentation Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/v1/ai/classify-department` | POST | Supporting/technical implementation | US 1.1 | None | Complainant Citizen | Auto-suggests the best department based on complaint message text to assist routing | Integrated | Documented |
| `/api/v1/ai/verify-resolution` | POST | Supporting/technical implementation | US 3.3 | US 3.2 | Dept Officer / Field Staff | Evaluates resolution proof (before/after photos and remarks) after field work completes | Integrated | Documented |
| `/api/v1/work-orders/dashboard-summary` | GET | Directly supports a story | US 3.5 | US 3.7 | Dept Officer / Field Staff | Summarizes assigned, due today, overdue, and efficiency metrics for work orders | Integrated | Documented |
| `/api/v1/complaints/officer-dashboard-summary` | GET | Directly supports a story | US 3.4 | US 3.5, US 4.7 | Dept Officer | Retrieves KPI summaries (pending, overdue SLA, workload) for department officers | Integrated | Documented |
| `/api/v1/complaints/my` | GET | Directly supports a story | US 1.4 | None | Complainant Citizen | Lists complaints submitted specifically by the logged-in citizen for status tracking | Integrated | Documented |
| `/api/v1/complaints/{complaint_id}` | PUT | Directly supports a story | US 1.1 | US 1.4 | Complainant Citizen | Updates/edits metadata of an existing complaint (title, description, category_id) | Integrated | Documented |
| `/api/v1/notifications/mark-all-read` | POST | Supporting/technical implementation | US 1.5 | None | Complainant Citizen | Resets notification feed state by marking all notifications for the user as read | Integrated | Documented |
| `/api/v1/notifications/summary` | GET | Supporting/technical implementation | US 1.5 | None | Complainant Citizen | Retrieves counts of unread notifications grouped by notification type for display | Integrated | Documented |
| `/api/v1/notifications/unread-count` | GET | Supporting/technical implementation | US 1.5 | None | Complainant Citizen | Retrieves raw unread count of notifications to update UI badge indicators | Integrated | Documented |
| `/api/v1/users/execution-providers` | GET | Supporting/technical implementation | US 3.7 | US 3.8, US 3.5 | Dept Officer | Lists registered municipal execution providers/contractors for work order dispatch | Integrated | Documented |

---

## Detailed Mapping and Rationale

### 1. `POST /api/v1/ai/classify-department`
* **Primary Story:** **US 1.1 — Category-based Submission**
  > "As a complainant citizen,
  > I want to submit a complaint by selecting an issue category,
  > So that it is routed to the correct department."
* **Milestone 4 AI Note:** AI classification of complaint message text is a Milestone 4 implementation/enhancement that automatically assists the category/department selection in the complaint submission form. The original Milestone 1 user story did not explicitly require AI/machine learning.
* **Classification:** *Supporting/technical implementation for a user story*

### 2. `POST /api/v1/ai/verify-resolution`
* **Primary Story:** **US 3.3 — Resolution Verification**
  > "As a Department Officer,
  > I want to review complaints marked as resolved,
  > So that only verified complaints are closed."
* **Supporting Story:** **US 3.2 — Photographic Proof Upload**
  > "As a Ground-level Worker / Field Staff,
  > I want to upload photographic proof after resolving a complaint,
  > So that the work can be verified before the complaint is closed."
* **Milestone 4 AI Note:** AI verification of before/after photos and clearance text is a Milestone 4 implementation/enhancement that assists the department officer during the verification process. The original Milestone 1 user stories did not explicitly require AI/machine learning.
* **Classification:** *Supporting/technical implementation for a user story*

### 3. `GET /api/v1/work-orders/dashboard-summary`
* **Primary Story:** **US 3.5 — Field Team Workload Monitoring**
  > "As a Department Officer,
  > I want to monitor the workload of field teams,
  > So that complaints can be distributed fairly and completed efficiently."
* **Supporting Story:** **US 3.7 — Work Order Receipt**
  > "As a Ground-level Worker / Field Staff,
  > I want to receive work orders assigned to my organisation,
  > So that I can schedule my workforce and begin the assigned work."
* **Classification:** *Directly supports a Milestone 1 user story*

### 4. `GET /api/v1/complaints/officer-dashboard-summary`
* **Primary Story:** **US 3.4 — Overdue Complaint Visibility**
  > "As a Department Officer,
  > I want to view complaints that have exceeded the expected resolution time,
  > So that I can take corrective action and prevent unnecessary delays."
* **Supporting Story:** **US 3.5 — Field Team Workload Monitoring** and **US 4.7 — Department Performance Summary**
  > **US 4.7:** "As a Department Officer, I want to view department performance metrics such as pending, resolved, and overdue complaints, So that I can identify bottlenecks and improve service delivery."
* **Classification:** *Directly supports a Milestone 1 user story*
* **Note:** This API is explicitly mapped to the Department Officer dashboard stories. It is *not* mapped to US 2.5, which is specifically written for the Ground-level Worker / Field Staff.

### 5. `GET /api/v1/complaints/my`
* **Primary Story:** **US 1.4 — Status Visibility**
  > "As a complainant citizen,
  > I want to view the current status of my complaint,
  > So that I know its progress without contacting the authority."
* **Classification:** *Directly supports a Milestone 1 user story*

### 6. `PUT /api/v1/complaints/{complaint_id}`
* **Primary Story:** **US 1.1 — Category-based Submission**
* **Supporting Story:** **US 1.4 — Status Visibility**
* **Rationale:** The request schema (`ComplaintUpdateRequest`) allows the authenticated citizen to edit or update details (such as title, description, and category_id) of a submitted complaint. This supports complaint submission management and routing adjustments before work starts.
* **Classification:** *Directly supports a Milestone 1 user story*

### 7. `POST /api/v1/notifications/mark-all-read`
* **Primary Story:** **US 1.5 — Status Notifications**
  > "As a complainant citizen,
  > I want to receive notifications whenever my complaint status changes,
  > So that I remain informed throughout the resolution process."
* **Classification:** *Supporting/technical implementation for a user story*
* **Rationale:** This endpoint is a technical state management API that supports the status notifications workflow by allowing the citizen to manage and clear their notification feed.

### 8. `GET /api/v1/notifications/summary`
* **Primary Story:** **US 1.5 — Status Notifications**
* **Classification:** *Supporting/technical implementation for a user story*
* **Rationale:** Retrieves a categorized count of unread notifications to support notification visibility and status awareness.

### 9. `GET /api/v1/notifications/unread-count`
* **Primary Story:** **US 1.5 — Status Notifications**
* **Classification:** *Supporting/technical implementation for a user story*
* **Rationale:** Retrieves the raw count of unread notifications to update the badge count in the user interface.

### 10. `GET /api/v1/users/execution-providers`
* **Primary Story:** **US 3.7 — Work Order Receipt**
* **Supporting Story:** **US 3.8 — Work Order Details & Location**, **US 3.5 — Field Team Workload Monitoring**
* **Classification:** *Supporting/technical implementation for a user story*
* **Rationale:** This endpoint fetches the list of available contractors or crews (execution providers), enabling the department officer to assign work orders to appropriate organizations. It does not represent a separate user story or a new contractor role.
