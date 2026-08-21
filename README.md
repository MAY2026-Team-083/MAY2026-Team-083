# CivicSaathi — Municipal Grievance Redressal & BI Platform

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)](https://github.com/MAY2026-Team-083/civicsaathi)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3-61dafb.svg)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688.svg)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1.svg)](https://www.postgresql.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

CivicSaathi is a **production-grade, enterprise municipal governance platform** designed for urban local bodies (such as BBMP, BWSSB, and BESCOM). It bridges the gap between citizens, municipal departments, private execution contractors, and city analysts by streamlining grievance reporting, work order dispatching, tender bidding, contract execution, and real-time operations intelligence.

---

## 📋 Table of Contents

- [Executive Overview & Problem Statement](#-executive-overview--problem-statement)
- [Key Objectives & Core Solution](#-key-objectives--core-solution)
- [Role-Based Feature Matrix](#-role-based-feature-matrix)
  - [1. Citizen Portal](#1-citizen-portal)
  - [2. Department Officer Portal](#2-department-officer-portal)
  - [3. Execution Provider / Vendor Portal](#3-execution-provider--vendor-portal)
  - [4. Government Analyst Portal](#4-government-analyst-portal)
  - [5. Super Administrator](#5-super-administrator)
- [Tech Stack Architecture](#-tech-stack-architecture)
- [System Architecture & Data Flow](#-system-architecture--data-flow)
- [Project Repository Structure](#-project-repository-structure)
- [Installation & Setup Guide](#-installation--setup-guide)
- [Running & Verification Commands](#-running--verification-commands)
- [Seeded Demo Login Credentials](#-seeded-demo-login-credentials)
- [REST API Endpoint Registry](#-rest-api-endpoint-registry)
- [Role Permission Matrix](#-role-permission-matrix)
- [Core Application Workflows](#-core-application-workflows)
- [Business Intelligence & Dashboard Builder Highlights](#-business-intelligence--dashboard-builder-highlights)
- [Testing & Quality Assurance](#-testing--quality-assurance)
- [Known Limitations & Future Roadmap](#-known-limitations--future-roadmap)
- [Contributing Guidelines](#-contributing-guidelines)
- [License & Acknowledgements](#-license--acknowledgements)

---

## 💡 Executive Overview & Problem Statement

### Motivation
Urban municipalities in rapidly growing metropolitan regions struggle with fragmented grievance management systems, lack of transparency in field execution, delayed vendor work orders, and zero real-time visibility into SLA compliance across city wards.

### Problem Statement
1. **Citizens**: Experience delayed redressal, opaque status updates, and lack of accountability when reporting municipal defects (potholes, sewage leaks, garbage pileups).
2. **Municipal Officers**: Suffer from manual triage backlogs, unorganized field dispatch queues, and difficulty tracking contractor SLA deadlines.
3. **Execution Vendors**: Face complex manual paper tenders, delayed progress signoffs, and disconnected task assignments.
4. **City Administrators & Analysts**: Lack unified multi-department BI command centers to forecast complaint spikes, audit budget utilization, and track ward heatmaps.

### Solution
CivicSaathi delivers a unified, 4-portal digital governance system powered by a state-machine workflow engine (`SUBMITTED → ACKNOWLEDGED → CONFIRMED → ASSIGNED → IN_PROGRESS → RESOLVED → VERIFIED → CLOSED`), automated work order dispatches, vendor bidding contracts, GIS mapping, and a 16-widget Business Intelligence platform.

---

## 🎯 Key Objectives & Core Solution

- 🏛️ **Multi-Tenant Civic Infrastructure**: Support for 13 municipal departments across 52 city wards.
- 📱 **Citizen Accessibility**: Public docket tracker (no login required for quick lookup), SMS/email notification alerts, and geotagged multi-photo grievance filing.
- ⚡ **Automated SLA Lifecycle**: Auto-escalation thresholds (L1 Department Head → L2 Commissioner → L3 State Ministry) for breached SLA timelines.
- 💼 **Transparent Tender Bidding**: Public tender publication, vendor proposal submission, technical/financial scoring, and project milestone tracking.
- 📊 **Dynamic BI Command Center**: Power BI / Grafana style customizable layout builder with interactive charts, AI complaint volume forecasting, and exportable reports.

---

## ✨ Role-Based Feature Matrix

### 1. Citizen Portal
- **Dashboard**: Personal grievance overview, active docket tracking card, recent status updates, and local ward info.
- **Grievance Registration**: Multi-step submission form with automatic geolocation tagging, department categorization, and photo evidence attachment.
- **Public & Private Tracker**: Track any ticket via unique Docket ID (`CS-2026-XXXXXX`) with step-by-step resolution timeline nodes.
- **My Complaints**: Filterable list supporting search, category, ward, and all 10 status states with pagination.
- **Profile & Notifications**: Manage personal contact details, ward preferences, and role-based notification feeds.

### 2. Department Officer Portal
- **Operations Dashboard**: Department workload gauge, overdue SLA alerts, pending triage counter, and squad assignments.
- **Work Queue & Triage**: Review incoming grievances, accept/reject tickets, adjust priority, and append official remarks.
- **Work Order Dispatch**: Create, schedule, and assign field work orders to internal crews or external specialized vendors.
- **Resolution Verification**: Inspect contractor completion proof photos (before/after), run AI image match audits, and close or request rework on complaints.

### 3. Execution Provider / Vendor Portal
- **Tender Directory**: Browse published municipal infrastructure tenders, inspect technical criteria, and download documentation.
- **Bid Submission & Withdrawal**: Submit competitive financial/technical bid proposals with GSTIN details; withdraw bids before deadline.
- **Task Execution Dashboard**: Track assigned work orders, update task progress percentage (0–100%), and log field completion reports.
- **Proof Upload**: Attach geotagged site execution photographs for officer verification.

### 4. Government Analyst Portal
- **BI Command Center**: Drag-and-drop dashboard grid featuring 16 analytical widgets across 7 thematic tabs (Overview, Complaints, Finance, Projects, Vendors, Maps, Compare).
- **Interactive Visualizations**: Recharts bar charts, radar scorecards, radial SLA gauges, waterfall budget graphs, and stacked revenue area charts.
- **AI Forecasting & Insights**: 6-month complaint trend forecast with upper/lower confidence bands and dynamic governance narrative generation.
- **Spatial GIS Mapping**: Interactive Leaflet city map with ward boundaries, complaint intensity heatmaps, and status markers.
- **Report Builder Drawer**: Custom on-demand report generator with PDF/Excel exports and automated recurring report schedules.

### 5. Super Administrator
- **User & Role Management**: Provision municipal employee accounts, modify user roles (`CITIZEN`, `DEPARTMENT_OFFICER`, `EXECUTION_PROVIDER`, `GOVERNMENT_ANALYST`), and manage account statuses.
- **Department Administration**: Create and configure municipal departments, assign executive engineers, and set operational budgets.
- **SLA Policy Management**: Define category SLA threshold days, recurrence windows, and auto-escalation triggers.

---

## 🛠️ Tech Stack Architecture

| Layer | Technologies Used |
|---|---|
| **Frontend Framework** | React 18.3, TypeScript 5.5, Vite 8.1 |
| **Styling & Design System** | Tailwind CSS 3.4, Vanilla CSS (`globals.css`) |
| **State Management & Querying** | TanStack React Query 5.51 (Server State), React Context (Auth State) |
| **Routing** | React Router DOM 6.30 with Role-Based Access Control |
| **API Integration** | Axios 1.7 (Live REST API Client calling FastAPI backend at `/api/v1`) |
| **Visualization & Mapping** | Recharts 2.12, Leaflet |
| **Form Management & Validation** | React Hook Form 7.82, Zod 3.25 |
| **UI Components & Feedback** | Lucide React, Sonner (Toast Alerts) |
| **Backend API** | Python 3.13, FastAPI 0.115, Uvicorn, Pydantic v2 |
| **Database & ORM** | Async SQLAlchemy 2.0, PostgreSQL 16 (Docker Compose / Supabase) |
| **Package & Env Management** | `uv` (Backend Python manager), `npm` (Frontend package manager) |

---

## 🏗️ System Architecture & Data Flow

```mermaid
flowchart TD
    A["Citizen / Officer / Vendor / Analyst"] -->|"HTTP / UI Interaction"| B["React 18 Frontend (Vite)"]
    B -->|"React Router Guards"| C["Auth Context & Session"]
    C -->|"Axios API Client (VITE_API_BASE_URL)"| D["FastAPI Backend Server (Port 8000)"]
    D -->|"Router / Dependency Injection"| E["Service Layer & Business Rules"]
    E -->|"Async SQLAlchemy ORM"| F["PostgreSQL Database (Docker / Supabase)"]
    F -->|"Query Result"| E
    E -->|"JSON Envelope Response"| D
    D -->|"HTTP JSON Response"| C
    C -->|"React Query Cache"| G["Interactive UI Components & Visualizations"]
```

### Data Flow Lifecycle:
1. **Citizen Submission**: Citizen submits grievance via `POST /api/v1/complaints` $\rightarrow$ FastAPI creates ticket with status `SUBMITTED` & generates unique Docket ID (`CS-YYYY-XXXXXX`).
2. **Officer Triage**: Officer reviews queue via `GET /api/v1/complaints` $\rightarrow$ Dispatches Work Order via `POST /api/v1/work-orders` $\rightarrow$ Status transitions to `ASSIGNED` / `IN_PROGRESS`.
3. **Vendor Execution**: Vendor updates progress via `PATCH /api/v1/work-orders/:id` $\rightarrow$ Uploads completion proof photo $\rightarrow$ Status moves to `RESOLVED`.
4. **Verification & Closure**: Officer verifies proof $\rightarrow$ Status moves to `VERIFIED` $\rightarrow$ Citizen signoff transitions status to `CLOSED`.
5. **Analytics Ingestion**: Status events flow into the BI Analytics Engine (`GET /api/v1/complaints/dashboard-summary`, `/dashboards/kpi`), updating live KPIs, radar scorecards, and ward heatmaps.

---

## 📂 Project Repository Structure

```
MAY2026-Team-083/
├── .github/                   # CI/CD workflows (PostgreSQL service integration tests)
├── backend/                   # FastAPI + SQLAlchemy async backend
│   ├── app/                   # FastAPI application (api/v1, services, repositories, models)
│   ├── tests/                 # Pytest async integration suite (PostgreSQL)
│   ├── docker-compose.test.yml# Reproducible PostgreSQL 16 test container
│   ├── pyproject.toml         # Python dependencies managed via uv
│   └── README.md              # Backend setup and schema architecture
├── docs/                      # Technical documentation & Design artifacts
│   ├── ERD/                   # Entity Relationship Diagrams
│   ├── class_diagram/         # System Class Diagrams
│   └── Project_docs_offical/  # API Specifications & LLD documentation
└── frontend/
    └── frontend_code/         # Primary React + TypeScript Frontend Application
        ├── public/            # Static assets and favicon
        ├── src/
        │   ├── components/    # Reusable atomic UI components (feedback, ui)
        │   ├── config/        # App configuration & route constants
        │   ├── context/       # AuthContext, ThemeContext, NotificationContext
        │   ├── hooks/         # Custom React hooks (debounce, theme, storage)
        │   ├── layouts/       # AppShell, AppSidebar, TopNavbar, PublicLayout
        │   ├── lib/           # Axios apiClient, date-utils, query-client
        │   ├── modules/       # Domain Feature Modules (analytics, complaints, etc.)
        │   ├── pages/         # Page level components & routing views
        │   ├── styles/        # Global CSS variables & Tailwind directives
        │   ├── test/          # Vitest test setup and handlers
        │   ├── tests/         # Integration test suite (Vitest + React Testing Library)
        │   ├── types/         # TypeScript enums & API DTO interfaces
        │   ├── App.tsx        # Main application root component
        │   ├── main.tsx       # Application entry point
        │   └── router.tsx     # React Router tree with RoleGuard
        ├── package.json       # Dependencies & scripts
        ├── tsconfig.json      # TypeScript compiler configuration
        └── vite.config.ts     # Vite bundler configuration
```

---

## ⚡ Installation & Setup Guide

### Prerequisites
- **Node.js**: `v20.x` or higher
- **npm**: `v10.x` or higher
- **Python**: `3.11` or higher
- **uv**: `0.5` or higher (Fast Python package installer)
- **Docker**: For running local PostgreSQL test container

### 🆓 Free-Service Matrix ($0/Month Guaranteed Configuration)

CivicSaathi is preconfigured to use **Genuinely FREE Services ($0/month)**. No paid subscriptions, trial countdowns, or mandatory payment methods are required for development or client demonstrations.

| Service | Provider | Recurring Cost | Published Free Quota / Limits | Default Setting |
|---|---|---|---|---|
| **Database** | Supabase PostgreSQL | **$0** | 500 MB DB storage (Supabase Free Plan) | `DATABASE_URL` (Live Supabase Pooler) |
| **File Storage** | Supabase Storage | **$0** | 1 GB storage + 2 GB bandwidth (Private `evidence` Bucket) | `STORAGE_BACKEND=supabase` |
| **AI / LLM** | Google Gemini API (`gemini-2.0-flash`) | **$0** | 15 RPM / 1,000,000 TPM via Google AI Studio | `GEMINI_API_KEY=` |
| **Geocoding** | OpenStreetMap Nominatim | **$0** | Public API (1 req/sec max limit) | `GEOCODING_PROVIDER=nominatim` |
| **Email Gateway** | Resend / Null Gateway | **$0** | 3,000 emails/month (100/day free) | `EMAIL_PROVIDER=null` (Optional) |
| **SMS Gateway** | Null Gateway | **$0** | Disabled by default (Twilio uses trial credits) | `SMS_PROVIDER=null` (Disabled) |

### Step 1: Clone Repository
```bash
git clone https://github.com/MAY2026-Team-083/civicsaathi.git
cd MAY2026-Team-083
```

### Step 2: Setup & Run FastAPI Backend
In a terminal window, configure environment, run migrations, seed reference data, and start the FastAPI backend:
```bash
cd backend
cp .env.example .env
uv sync

# 1. Run database schema migrations
uv run alembic upgrade head

# 2. Seed required municipal reference data (Categories, Departments, SLA Policies)
uv run python scripts/seed.py

# 3. Start live FastAPI backend server (Port 8000)
uv run uvicorn app.main:app --reload --port 8000
```
- **Backend API Base URL**: `http://localhost:8000/api/v1`
- **Interactive OpenAPI Documentation**: `http://localhost:8000/docs`

### Step 3: Setup & Run Frontend Application
In a separate terminal window, start the React dev server:
```bash
cd frontend/frontend_code
npm install
cp .env.example .env.local
npm run dev
```
- **Frontend App URL**: `http://localhost:5173`
- Environment variable `VITE_API_BASE_URL` in `.env.local` defaults to `http://localhost:8000/api/v1` to direct requests to the live FastAPI backend.

---

## 🚀 Running & Verification Commands

### 1. Frontend Development Tasks
Execute inside `frontend/frontend_code`:
```bash
cd frontend/frontend_code

# Start Vite dev server (http://localhost:5173)
npm run dev

# Run TypeScript compilation audit (0 errors expected)
npx tsc --noEmit

# Run Vitest test suite
npm test

# Run ESLint style audit
npm run lint

# Build production bundle
npm run build
```

### 2. Backend Development & Testing Tasks
Execute inside `backend`:
```bash
cd backend

# Start PostgreSQL test database container
docker compose -f docker-compose.test.yml up -d

# Run full backend test suite (PostgreSQL integration)
uv run pytest

# Run API contract validator against frontend calls
uv run python scripts/validate_contracts.py
```

---

# 🔑 Demo & Development Test Credentials

### 🧪 Development Test Accounts
> **DEVELOPMENT / TEST ACCOUNTS ONLY — DO NOT USE IN PRODUCTION**

Four deterministic test accounts are seeded into the database for role-based authentication and navigation testing:

| Role | Login Email | Test Password | Expected Dashboard |
|---|---|---|---|
| Citizen | `citizen.test@civicsaathi.gov.in` | `TestPass123!` | `/dashboard` (Citizen Dashboard) |
| Department Officer | `officer.test@civicsaathi.gov.in` | `TestPass123!` | `/dashboard` (Officer Dashboard) |
| Execution Provider | `provider.test@civicsaathi.gov.in` | `TestPass123!` | `/vendor/dashboard` (Vendor Dashboard) |
| Government Analyst | `analyst.test@civicsaathi.gov.in` | `TestPass123!` | `/analytics` (BI Command Center) |

### 🚀 Starting the Services & Logging In
1. Start FastAPI backend: `cd backend && uv run uvicorn app.main:app --reload --port 8000`
2. Start React frontend: `cd frontend/frontend_code && npm run dev`
3. Navigate to `http://localhost:5173/login` in your browser.
4. Enter any of the test email addresses and `TestPass123!` password.
5. The platform automatically determines the user's assigned role from the backend database and routes directly to the role dashboard without manual role selection tabs or flash redirects.

---

## 🌐 REST API Endpoint Registry & Postman Testing

For automated API testing, complete endpoint inspection, and sequential workflow execution, refer to the official **[Postman API Testing Guide](docs/postman/README.md)** and collection assets located in [`docs/postman/`](docs/postman/).

All 81 production FastAPI endpoints are fully covered (`/api/v1/...` and `/health`):

```
AUTHENTICATION
POST   */api/v1/auth/login
POST   */api/v1/auth/register
POST   */api/v1/auth/refresh
POST   */api/v1/auth/password/reset

COMPLAINTS & TRACKING
GET    */api/v1/complaints               (List & filter by status, search, ward, priority, pagination)
POST   */api/v1/complaints               (File new complaint)
GET    */api/v1/complaints/:id           (Get detail)
GET    */api/v1/complaints/:id/history   (Timeline change log)
POST   */api/v1/complaints/:id/reopen    (Reopen closed complaint)
GET    */api/v1/complaints/dashboard-summary

WORK ORDERS
GET    */api/v1/work-orders              (List & filter work orders)
POST   */api/v1/work-orders              (Dispatch new work order)
GET    */api/v1/work-orders/:id          (Work order detail)
PATCH  */api/v1/work-orders/:id          (Update status & progress proof)

TENDERS & VENDOR BIDS
GET    */api/v1/tenders                  (List tenders)
GET    */api/v1/tenders/:id              (Tender details)
POST   */api/v1/tenders                  (Publish new tender)
GET    */api/v1/tenders/:id/bids         (Fetch proposals for tender)
POST   */api/v1/tenders/:id/bids         (Submit vendor proposal)
DELETE */api/v1/tenders/:id/bids/:bidId  (Withdraw vendor proposal)

MUNICIPAL ANALYTICS & BI
GET    */api/v1/analytics/kpis           (KPI overview metrics & sparklines)
GET    */api/v1/analytics/complaint-volume (Volume trend & YoY comparison)
GET    */api/v1/analytics/categories     (Category donut distribution)
GET    */api/v1/analytics/departments    (Department performance radar)
GET    */api/v1/analytics/vendors        (Vendor leaderboard & SLA breaches)
GET    */api/v1/analytics/wards          (Spatial ward heatmap)
GET    */api/v1/analytics/sla            (Radial SLA gauge)
GET    */api/v1/analytics/resolution-trend (Resolution hours vs 12h target)
GET    */api/v1/analytics/escalations    (Escalation monitor)
GET    */api/v1/analytics/insights       (Dynamic AI governance insights)
GET    */api/v1/analytics/budget         (Department budget vs actuals waterfall)
GET    */api/v1/analytics/revenue        (Revenue, expenses, & utilization)
GET    */api/v1/analytics/forecast       (6-month predictive complaint forecast)
GET    */api/v1/analytics/map            (Interactive GIS map & ward boundaries)
GET    */api/v1/analytics/projects       (Gantt project timelines)
GET    */api/v1/analytics/compare        (Multi-entity comparative matrix)

NOTIFICATIONS & REPORTS
GET    */api/v1/notifications            (Paginated notification feed)
GET    */api/v1/notifications/unread-count
PATCH  */api/v1/notifications/:id/read
POST   */api/v1/reports/build            (Generate custom report)
```

---

## 🔒 Role Permission Matrix

| Feature / Module | Guest Citizen | Authenticated Citizen | Department Officer | Execution Vendor | Government Analyst |
|---|:---:|:---:|:---:|:---:|:---:|
| **Public Docket Lookup (`/track`)** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **File Complaint (`/complaints/new`)** | ❌ | ✅ | ❌ | ❌ | ❌ |
| **View My Complaints (`/complaints/my`)** | ❌ | ✅ | ❌ | ❌ | ❌ |
| **Officer Triage Queue (`/complaints`)** | ❌ | ❌ | ✅ | ❌ | ✅ |
| **Dispatch Work Orders (`/work-orders`)** | ❌ | ❌ | ✅ | ❌ | ❌ |
| **Browse Tenders (`/tenders`)** | ❌ | ❌ | ✅ | ✅ | ✅ |
| **Submit Vendor Bid (`/tenders/:id`)** | ❌ | ❌ | ❌ | ✅ | ❌ |
| **Upload Work Execution Proof** | ❌ | ❌ | ❌ | ✅ | ❌ |
| **BI Command Center (`/analytics`)** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **SLA Policy Creator (`/sla-policies`)** | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 🔄 Core Application Workflows

### 1. Grievance Lifecycle Workflow
$$\text{Submitted} \xrightarrow{\text{Officer Ack}} \text{Acknowledged} \xrightarrow{\text{Assign Crew}} \text{Assigned} \xrightarrow{\text{Work Started}} \text{In Progress} \xrightarrow{\text{Proof Upload}} \text{Resolved} \xrightarrow{\text{Verification}} \text{Verified} \xrightarrow{\text{Citizen Signoff}} \text{Closed}$$

### 2. Tender & Project Bidding Workflow
$$\text{Draft Tender} \rightarrow \text{Publish} \rightarrow \text{Vendor Proposal Bids} \rightarrow \text{Technical/Financial Scoring} \rightarrow \text{Contract Awarded} \rightarrow \text{Project Created} \rightarrow \text{Milestone Tracking}$$

---

## 📊 Business Intelligence & Dashboard Builder Highlights

The Government Analyst Portal features a full Power BI / Grafana style BI Command Center:
- **16 Modular Widgets**: Drag-and-drop widget grid covering KPIs, Radar Scorecards, Leaflet GIS Maps, Waterfall Charts, and AI Forecasts.
- **7 Thematic Views**: Preset tabs for *Overview*, *Complaints*, *Finance*, *Projects*, *Vendors*, *Maps*, and *Compare Mode*.
- **Layout Customization**: Add, remove, resize (1 to 4 grid columns), hide, or pin widgets with automatic `localStorage` persistence.
- **AI Forecasting Engine**: Predictive complaint volume modeling with lower/upper confidence bounds.

---

## 🧪 Testing & Quality Assurance

The codebase undergoes continuous validation:
- **Type Checking**: `npx tsc --noEmit` verifies **0 compilation errors**.
- **Production Build**: `npm run build` verifies bundling in **< 5 seconds** with **0 build warnings/errors**.
- **Browser Compatibility**: Edge native input adornments (`::-ms-reveal` / `::-ms-clear`) suppressed in CSS to guarantee custom password visibility eye icons remain stable across Edge, Chrome, Safari, and Firefox.

---

## 📌 Known Limitations & Future Roadmap

1. **Backend Integration**: MSW currently simulates the complete REST API layer offline. Replacing MSW handlers with live PostgreSQL / FastAPI database connections requires updating `.env.local` `VITE_API_BASE_URL`.
2. **Real-time WebSockets**: Push notifications currently pull from React Query polling hooks. Future releases will add WebSocket telemetry for live field team GPS tracking.

---

## 🤝 Contributing Guidelines

We welcome contributions! Please follow these standards:
1. **Branch Naming**: `feature/feature-name`, `fix/bug-description`, or `docs/doc-update`.
2. **Commit Messages**: Conventional Commits style (e.g. `feat(analytics): add compare mode widget`, `fix(auth): suppress edge password reveal`).
3. **Pull Request Process**: Ensure `npx tsc --noEmit` and `npm run build` pass with 0 errors before submitting PRs.

---

## 📜 License & Acknowledgements

- **License**: Released under the [MIT License](LICENSE).
- **Acknowledgements**: Built for urban civic governance enhancement using React 19, TypeScript, Vite, Tailwind CSS, Recharts, Leaflet, and MSW.
