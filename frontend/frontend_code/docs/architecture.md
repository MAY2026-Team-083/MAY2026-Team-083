# Architecture Overview

## Feature‑Based Architecture

The CivicSaathi frontend is organized around **features** (also called *domains*). Each feature lives under `src/modules/<feature>/` and contains everything that is specific to that business area – pages, components, hooks, services, types, mocks, etc. This layout keeps related code close together, makes it easy for a developer to locate everything for a given feature, and simplifies ownership and testing.

## Top‑Level Responsibilities

| Folder | Primary Responsibility |
|--------|------------------------|
| `modules/` | Feature‑specific code. Each sub‑folder represents a bounded context (e.g., `auth`, `dashboard`, `complaints`). Contains `components/`, `pages/`, `hooks/`, `services/`, `types/`, `mock/`, and a small `README.md`.
| `components/ui` | Generic, reusable UI primitives that have **no knowledge of business logic** (e.g., `Button`, `Input`, `Card`, `Modal`). Styled via the shared `theme/` tokens.
| `components/feedback` | Shared feedback‑related components such as toast notifications, alerts, loading spinners, and error banners.
| `lib/` | Low‑level infrastructure utilities that are **agnostic of any feature**: API client, query client, date helpers, storage‑key constants, generic utilities.
| `layouts/` | Application‑wide layout components that wrap pages (e.g., `MainLayout`, `AuthLayout`). They handle structural concerns like navigation, sidebars, and theme toggling.
| `theme/` | Design‑token source (colors, spacing, radius, shadows, typography, Tailwind preset). Exported via a barrel (`index.ts`) for easy consumption.
| `assets/` | Static assets – images, fonts, SVG icons that are used across the application.
| `mocks/` | Mock data and API‑response fixtures used by development and testing environments.

## Dependency Rules & Import Direction

1. **Feature modules may import from**:
   - `lib/` utilities
   - `theme/` tokens (via the barrel)
   - `components/ui` and `components/feedback` for shared UI pieces
   - `assets/` for static resources
   - Their own sibling folders (`components/`, `hooks/`, etc.)
2. **Shared UI components (`components/ui`, `components/feedback`) may import from**:
   - `theme/` (design tokens)
   - `lib/` (utility functions only)
3. **`lib/` and `theme/` must remain **independent** of any feature module**. They cannot import from `modules/` nor from each other in a circular way.
4. **Layouts** can import from `components/ui`, `components/feedback`, and `theme/`, but should not directly depend on feature‑specific code.
5. **Mocks** live under `src/mocks/` (or within each feature’s `mock/` sub‑folder) and are only referenced in development/test utilities, not in production builds.

## Folder Ownership

- **Feature Teams** own their respective `src/modules/<feature>/` directory.
- **UI/Design Team** owns `src/components/ui` and `src/components/feedback`.
- **Infrastructure Team** owns `src/lib/` and `src/theme/`.
- **Build/DevOps** owns `src/assets/` and top‑level `docs/`.

## Import Conventions

All import paths should use the `@/` alias (configured in `vite.config.ts`) to keep them concise and resilient to refactoring. Example:
```ts
import { Button } from '@/components/ui/button';
import { useAuth } from '@/modules/auth/hooks/useAuth';
```
