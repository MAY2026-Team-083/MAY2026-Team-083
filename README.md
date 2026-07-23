
# CivicSaathi – Introduction

CivicSaathi is a **civic‑grievance redressal platform** designed to empower citizens to report problems, track their progress, and receive resolutions from the appropriate municipal departments.

The platform implements a clear, end‑to‑end workflow:

1. **Complaint submission** – A citizen (or guest) files a complaint with optional media and location data.
2. **Department routing** – A Department Officer is assigned to the complaint and creates a work order.
3. **Execution** – An Execution Provider (in‑house unit) carries out the work, uploads proof, and marks the task as completed.
4. **Verification** – The work is verified by an officer and the complaint is closed.

Key features include:

- **Role‑based access** (Citizens, Department Officers, Execution Providers, Government Analysts, Admin).
- **State machine** for complaint lifecycle (`SUBMITTED → ACKNOWLEDGED → … → CLOSED`).
- **Rich data model** (users, complaints, work orders, evidence, notifications, SLA policies, reporting).
- **Extensible design** – the current codebase provides a fully styled React frontend; the backend (FastAPI) and database (PostgreSQL) are described in the design documents and will be added later.

The repository you are looking at contains the **frontend** implementation (React + TypeScript, built with Vite) and all design artefacts (ERD, class diagrams, user stories). Use the installation steps below to get the UI up and running locally.

---

### Quick Install & Run (copy‑paste)

```bash
# Clone the repo
git clone <REPO_URL>
cd MAY2026-Team-083

# Install Node (>=20) if needed, then dependencies
cd frontend/frontend_code
npm install

# Set environment (copy example)
cp .env.development .env.local   # edit if you need a different API URL

# Start the dev server
npm run dev

# Open http://localhost:5173 in your browser
```
