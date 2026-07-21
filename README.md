# CivicSaathi

CivicSaathi is a civic-grievance redressal platform. Its first implementation slice lets a
citizen submit and track a complaint, a Department Officer route it, and an Execution Provider
carry out and report the assigned work.

## Agreed vocabulary and scope

- **Execution Provider** is the one accountable organisation or municipal unit that receives a
  work order. The API role is `EXECUTION_PROVIDER`; there is no `CONTRACTOR` or `EXECUTION_TEAM`
  role.
- **Core flow:** registered citizen → complaint (location required, media optional) → Department
  Officer assignment → work order to an in-house Execution Provider → progress/proof → officer
  verification and closure.
- **Tender and Project are out of core flow.** The existing diagrams, ERD tables, and API entries
  are reference-only and must not be implemented in the first slice. Contracted providers are
  reserved for that later flow.
- A user may own many sessions. Password reset invalidates all of that user's sessions.

The authoritative design sources are the Markdown component/class/API documents and
`docs/Project_docs_offical/04_ERD/civicsaath_erd.dbml`. Exported PDFs and screenshots are
snapshots; regenerate them after an agreed design-source change.

## Implementation plan

1. **Foundation:** create the FastAPI application in `backend/`, configure PostgreSQL and
   migrations, and implement the `users`, `user_sessions`, `departments`, and
   `execution_providers` tables. Add JWT access/refresh tokens and role/ownership checks.
2. **Complaint intake:** implement citizen registration/login, complaint creation, required
   location validation, optional media upload through an object-storage adapter, and the citizen
   complaint/history views.
3. **Operations:** implement owner/contributor department assignments, work-order creation with
   `executionProviderId`, provider-only progress updates, completion evidence, verification,
   return-for-correction, and closure.
4. **Cross-cutting behaviour:** add status-history writes, lifecycle notifications, SLA policy
   reads, audit logging, and tests for authorization and state transitions.
5. **Frontend integration:** replace the standalone prototype data with the versioned `/api/v1`
   endpoints only after each vertical-slice endpoint is tested. Keep one shared API client,
   typed request/response models, loading/error/empty states, and role-based route guards.

## Team handoff rules

- Update the LLD, ERD, API catalogue, and frontend contract in the same pull request whenever a
  persisted field, enum, role, or endpoint changes.
- Do not add Tender/Project work to a core-flow sprint without first removing its
  `OUT-OF-CORE-FLOW` label in all four sources and agreeing its approval workflow.
- Use `executionProviderId` / `execution_provider_id` consistently. Do not reintroduce
  `executionTeamId`, `execution_team_id`, or a separate Contractor actor.
- The core smoke test is: register/login → submit complaint without media → assign department
  → create work order → provider progress/proof → verify and close.

## Current repository status

The frontend contains static screen prototypes. The backend implementation has not yet been
created; the documents above are the agreed contract for that work.
