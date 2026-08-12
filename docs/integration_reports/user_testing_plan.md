# CivicSaathi — Milestone 4 User Testing Plan & Feedback Template

This document provides the official plan, test scenarios, and feedback collection template for User Acceptance Testing (UAT) of the Milestone 4 features.

---

## 1. Current Status
**PENDING**
* Actual user testing sessions with municipal administrators, department officers, and citizens have not yet been conducted on staging/production environments. This document serves as the guide for the upcoming testing cycle.
* **Important:** No user testing sessions or results are fabricated in this document. UAT remains purely in a planning status.

---

## 2. Target User Roles and Epic Alignments

The user testing scenarios correspond to the five core Epics from the Milestone 1 Deliverables:

1. **Citizen User (Epic 1 — Complaint Submission & Tracking):**
   * Tests complaint filing, location sharing, photo evidence uploading, status visibility in own history, and notification feeds.
2. **Department Officer (Epic 2 — Complaint Assignment & Routing & Epic 3 — Field Resolution, Verification & Contractor Coordination):**
   * Tests dashboard metrics, incoming complaint review, work order assignment to execution providers, and resolution verification (including returning incomplete reports).
3. **Execution Provider / Ground-level Worker (Epic 3 — Field Resolution, Verification & Contractor Coordination):**
   * Tests dashboard summary metrics, work order details, location views, status updates, and uploading photographic proof.
4. **Government Analyst / Department Officer (Epic 4 — Reporting, Analytics & KPI Dashboard & Epic 5 — Escalation, Policy Intervention & Community Engagement):**
   * Tests dashboard performance summaries, analytics charts, tender publication, and project progress monitoring.

---

## 3. Core Test Scenarios

### Scenario A: Citizen Triage & Submission (Epic 1 — US 1.1, US 1.2, US 1.3, US 1.4)
* **Goal:** Verify that a citizen can submit a complaint, upload evidence, locate the issue via map/GPS, and track status.
1. Log in as a Citizen.
2. Navigate to "Submit Complaint".
3. Enter description: *"Large garbage pile blocking the sidewalk on Park Avenue."* (Verify backend triggers the AI classification service to suggest the department under **US 1.1**).
4. Upload a placeholder file as before-resolution photographic proof (verifies **US 1.2**).
5. Capture location on the map integration (verifies **US 1.3**).
6. Click "Submit".
7. Navigate to "My Complaints" and verify the complaint is displayed with a status of `SUBMITTED` (verifies status visibility under **US 1.4**).

### Scenario B: Officer Review & Work Order Creation (Epic 2 — US 2.1, US 2.3 & Epic 3 — US 3.5, US 3.7, US 3.8)
* **Goal:** Verify that an officer can review complaints, prioritize them, check workloads, and assign work orders.
1. Log in as an Officer.
2. Navigate to the Incoming Complaints list.
3. Select the complaint submitted in Scenario A (verifies review capability under **US 2.1**).
4. Update the priority to `HIGH` or `CRITICAL` (verifies severity-based prioritization under **US 2.3**).
5. View the workloads of execution teams to distribute the complaint fairly (verifies workload monitoring under **US 3.5**).
6. Dispatch the complaint by assigning it to a registered contractor (the execution provider list is fetched from `/api/v1/users/execution-providers`).
7. Confirm that the work order is generated (verifies work order receipt/dispatch under **US 3.7** and details/location under **US 3.8**).

### Scenario C: Provider Work Execution & Proof Upload (Epic 3 — US 3.1, US 3.2, US 3.7, US 3.8, US 3.9, US 3.10)
* **Goal:** Verify that the field staff can view their assigned work orders, prioritize critical items, view deadlines, perform work, and upload proof.
1. Log in as an Execution Provider (Ground-level Worker).
2. Open the "Provider Dashboard" (verifies assigned work orders dashboard under **US 3.7**).
3. Select the newly assigned work order to view details, location coordinates, deadline, and priority (verifies **US 3.8**, **US 3.9**, and **US 3.10**).
4. Perform work simulation and click "Upload Completion Proof".
5. Enter remarks: *"All trash cleared from the sidewalk and pavement washed."*
6. Upload after-resolution photographic proof (verifies photographic proof upload under **US 3.2**).
7. Submit the verification proof, updating the work order status (verifies status update under **US 3.1**).

### Scenario D: Resolution Verification & Closure (Epic 3 — US 3.3, US 3.6, US 3.12)
* **Goal:** Verify that an officer can review completed work orders and properly close them or return them for correction.
1. Log in as an Officer.
2. Navigate to "Resolved Complaints" or open the Officer Dashboard.
3. Open the complaint marked as resolved in Scenario C.
4. Verify the before and after photos (AI resolution verification evaluates the proof to assist the officer, verifying **US 3.3**).
5. Choose one of two branches:
   * **Branch 1 (Return for Correction):** If the work is incomplete, enter remarks and click "Return to Field" (verifies returning incomplete reports under **US 3.6**).
   * **Branch 2 (Verify and Close):** If the work is complete, click "Approve and Close" (verifies proper complaint resolution and closure under **US 3.12**).

### Scenario E: Analytics & Performance Monitoring (Epic 4 — US 4.1, US 4.7)
* **Goal:** Verify that officers and analysts can view performance charts and summaries.
1. Log in as a Department Officer or Government Analyst.
2. Access the Officer Dashboard or Analytics page.
3. View the performance metrics (pending complaints, resolved count, MTTR, SLA overdue, and workload percentages, verifying **US 4.1** and **US 4.7**).

### Scenario F: Escalation, Policy, and Tenders (Epic 5 — US 5.2, US 5.6, US 5.7, US 5.8, US 5.9)
* **Goal:** Verify policy intervention workflows and tendering for long-standing or recurring issues.
1. Log in as a Government Analyst or Officer.
2. View the system-generated alerts for complaints unresolved beyond 15 days (verifies long-standing alerts under **US 5.2**).
3. Access recurring complaint threshold alerts (verifies threshold triggers under **US 5.6**).
4. Review the details for preparing tender documents (verifies **US 5.7**).
5. View published tenders and awarded contractor assignments (verifies **US 5.8**).
6. Track project progress and milestone reports (verifies progress monitoring under **US 5.9**).

---

## 4. User Feedback Form (Template)
The following structured form will be completed by each tester during UAT sessions:

* **Tester Name / Role:** ________________________
* **Date of Test:** ________________________
* **Environment:** Staging / Local Dev

| Feature / Scenario | Relevant Epic / Story | Ease of Use (1-5) | Expected Outcome Met? (Y/N) | Issues / Bugs Found | Feedback / Comments |
|---|---|:---:|:---:|---|---|
| Citizen Triage & Submission | Epic 1 (US 1.1–1.4) | | | | |
| Officer Review & Work Order Creation | Epic 2 & 3 (US 2.1, 2.3, 3.5, 3.7) | | | | |
| Provider Work & Proof Upload | Epic 3 (US 3.1, 3.2, 3.7–3.10) | | | | |
| Resolution Verification & Closure | Epic 3 (US 3.3, 3.6, 3.12) | | | | |
| Analytics & Performance | Epic 4 (US 4.1, 4.7) | | | | |
| Policy & Tenders | Epic 5 (US 5.2, 5.6–5.9) | | | | |

* **Overall Qualitative Feedback:**
  *(What went well? What needs improvement?)*
  
  
* **Blockers Identified:**
  *(List any critical failures that prevent key workflows)*
