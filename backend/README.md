# CivicSaathi — Dummy Backend for Frontend Development & Demonstrations

A lightweight, zero-database Python Flask dummy server providing API compatibility with the CivicSaathi frontend application.

> **Note:** This dummy backend is built exclusively for frontend development, UI testing, and live demonstrations. The production backend will be developed in Milestone 3.

---

## 🚀 Quick Start & How to Run

### 1. Setup Virtual Environment & Dependencies

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:
* **Windows (PowerShell/CMD):**
  ```powershell
  .venv\Scripts\activate
  ```
* **Linux / macOS:**
  ```bash
  source .venv/bin/activate
  ```

Install requirements:
```bash
pip install -r requirements.txt
```

### 2. Running the Backend Server

```bash
python app.py
```

The server will start on: **`http://localhost:8000`**

---

## 🔐 Demo Accounts

Use any of the following pre-configured demo credentials on the frontend login page (`/login`):

| Role | Email | Password | Access Rights |
|---|---|---|---|
| **Citizen** | `citizen@civicsaathi.gov.in` | `password123` | File & track complaints, view profile, receive notifications |
| **Department Officer** | `officer@civicsaathi.gov.in` | `password123` | Triage complaints, issue work orders, verify completed tasks |
| **Execution Provider** | `exec@civicsaathi.gov.in` | `password123` | View assigned work orders, upload before/after proof |
| **Government Analyst** | `analyst@civicsaathi.gov.in` | `password123` | View analytics, SLA policies, escalations, generate reports |

*(Note: Logging in with any email/password pair will automatically issue a valid dummy JWT session).*

---

## 📡 Supported API Endpoints

### Auth & User Management
* `POST /api/v1/auth/login`
* `POST /api/v1/auth/logout`
* `POST /api/v1/auth/token/refresh`
* `POST /api/v1/users/register`
* `GET /api/v1/users/me`
* `GET /api/v1/profile`
* `PUT /api/v1/profile`
* `POST /api/v1/profile/password`

### Complaint Management
* `GET /api/v1/complaints`
* `POST /api/v1/complaints`
* `GET /api/v1/complaints/<id>`
* `PUT /api/v1/complaints/<id>`
* `GET /api/v1/complaints/<id>/history`
* `POST /api/v1/complaints/<id>/reopen`
* `POST /api/v1/complaints/<id>/close`
* `GET /api/v1/complaints/dashboard-summary`
* `GET /api/v1/complaints/officer-dashboard-summary`

### Assignments & Work Orders
* `GET /api/v1/complaints/<id>/assignments`
* `POST /api/v1/complaints/<id>/assignments`
* `GET /api/v1/work-orders`
* `POST /api/v1/work-orders`
* `GET /api/v1/work-orders/<id>`
* `POST /api/v1/work-orders/<id>/completion-proof`
* `POST /api/v1/work-orders/<id>/verify`
* `GET /api/v1/work-orders/dashboard-summary`
* `GET /api/v1/work-order-batches`

### Departments
* `GET /api/v1/departments`
* `POST /api/v1/departments`
* `GET /api/v1/departments/<id>`
* `GET /api/v1/departments/<id>/officers`
* `POST /api/v1/departments/<id>/officers`
* `DELETE /api/v1/departments/<dept_id>/officers/<officer_id>`

### Reports & Analytics
* `POST /api/v1/reports`
* `GET /api/v1/reports`
* `GET /api/v1/reports/<id>/export`
* `GET /api/v1/report-schedules`
* `POST /api/v1/report-schedules`
* `GET /api/v1/dashboards/kpi`

### SLA & Escalations
* `GET /api/v1/sla-policies`
* `POST /api/v1/sla-policies`
* `GET /api/v1/sla-policies/<id>/overdue-complaints`
* `GET /api/v1/sla-policies/<id>/chronic-complaints`
* `GET /api/v1/escalations/kpi-summary`

### Notifications & Media Uploads
* `GET /api/v1/notifications`
* `GET /api/v1/notifications/unread-count`
* `PATCH /api/v1/notifications/<id>/read`
* `PATCH /api/v1/notifications/read-all`
* `POST /api/v1/media/upload`
* `GET /uploads/<filename>`

---

## 📁 Directory Layout

```
backend/
├── app.py              # Flask server & routes
├── data.py             # In-memory fixture store
├── requirements.txt    # Dependencies (flask, flask-cors)
├── .env.example        # Environment defaults
├── README.md           # Instructions
└── uploads/            # File upload storage
```
