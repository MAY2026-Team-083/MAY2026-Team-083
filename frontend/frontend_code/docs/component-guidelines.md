# Component Guidelines

## Where a component belongs

| Location | When to use |
|----------|------------|
| **components/ui** | Pure presentational components that are **visual** only and have **no business‑logic** or feature‑specific data. Examples: `Button`, `Icon`, `Card`, `Modal`, `Input`, `Badge`.
| **components/feedback** | UI pieces that provide **user feedback** such as toasts, alerts, spinners, and loading overlays. They are generic across the app.
| **modules/<feature>/components** | Components that **encapsulate domain logic** or compose several UI primitives into a feature‑specific view. Examples: `ComplaintForm`, `DashboardStatsCard`, `UserProfileHeader`.

## Practical examples

- **Button** – used everywhere, lives in `components/ui/Button.tsx`.
- **Toast** – generic notification, lives in `components/feedback/Toast.tsx`.
- **ComplaintList** – renders a list of complaints, may need to call complaint service, lives in `modules/complaints/components/ComplaintList.tsx`.
- **DashboardStatsCard** – combines chart, title, and summary specific to the dashboard, lives in `modules/dashboard/components/DashboardStatsCard.tsx`.

## Decision checklist
1. **Is the component reusable across multiple features?** → `components/ui`.
2. **Is it only for showing feedback/status?** → `components/feedback`.
3. **Does it need feature‑specific data or services?** → `modules/<feature>/components`.
4. **Does it combine several UI primitives to form a domain‑specific widget?** → Feature component.

---
*Keep the folder hierarchy tidy; whenever you create a new component, add an index export in the containing folder.*
