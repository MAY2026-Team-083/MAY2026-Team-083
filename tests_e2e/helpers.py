"""Shared helpers and DB / Playwright utilities for CivicSaathi E2E Quality Audit."""

import asyncio
import os
import sys
import json
import time
from typing import Any, Dict, List, Optional
from playwright.sync_api import sync_playwright, Page, Browser, BrowserContext, Response, Request

# Ensure backend package is in python path
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.db.session import AsyncSessionLocal
from app.db.models.user import User
from app.db.models.complaint import Complaint
from app.db.models.department import Department
from app.db.models.tender import Tender, Project
from sqlalchemy import select, func, text

BASE_URL = "http://localhost:5173"
API_BASE_URL = "http://localhost:8000/api/v1"

CREDENTIALS = {
    "CITIZEN": {
        "email": "citizen.test@civicsaathi.gov.in",
        "password": "TestPass123!",
        "name": "Test Citizen (Alpha)",
    },
    "DEPARTMENT_OFFICER": {
        "email": "officer.test@civicsaathi.gov.in",
        "password": "TestPass123!",
        "name": "Test Officer",
    },
    "EXECUTION_PROVIDER": {
        "email": "provider.test@civicsaathi.gov.in",
        "password": "TestPass123!",
        "name": "Apex Infra Solutions Pvt Ltd",
    },
    "GOVERNMENT_ANALYST": {
        "email": "analyst.test@civicsaathi.gov.in",
        "password": "TestPass123!",
        "name": "Test Governance Analyst",
    },
    "ADMIN": {
        "email": "admin.test@civicsaathi.gov.in",
        "password": "TestPass123!",
        "name": "System Administrator",
    },
}

class TelemetryCollector:
    def __init__(self):
        self.console_errors: List[Dict[str, Any]] = []
        self.console_warnings: List[Dict[str, Any]] = []
        self.network_requests: List[Dict[str, Any]] = []
        self.failed_requests: List[Dict[str, Any]] = []
        self.dead_buttons: List[Dict[str, Any]] = []
        self.broken_links: List[Dict[str, Any]] = []
        self.mutations_observed: List[Dict[str, Any]] = []

    def attach_to_page(self, page: Page):
        page.on("console", lambda msg: self._handle_console(msg, page.url))
        page.on("pageerror", lambda err: self._handle_page_error(err, page.url))
        page.on("request", lambda req: self._handle_request(req))
        page.on("response", lambda res: self._handle_response(res))

    def _handle_console(self, msg, url: str):
        if msg.type == "error":
            text = msg.text
            self.console_errors.append({"url": url, "text": text, "location": msg.location})
        elif msg.type == "warning":
            self.console_warnings.append({"url": url, "text": msg.text})

    def _handle_page_error(self, err, url: str):
        self.console_errors.append({"url": url, "text": f"Uncaught exception: {str(err)}", "type": "uncaught_exception"})

    def _handle_request(self, req: Request):
        pass

    def _handle_response(self, res: Response):
        req = res.request
        url = req.url
        status = res.status
        method = req.method
        
        # Track API calls
        if "/api/v1" in url:
            entry = {
                "method": method,
                "url": url,
                "status": status,
                "post_data": req.post_data,
            }
            self.network_requests.append(entry)
            if method in ["POST", "PUT", "PATCH", "DELETE"]:
                self.mutations_observed.append(entry)
            if status >= 400:
                self.failed_requests.append(entry)

def login_user(page: Page, role: str) -> bool:
    cred = CREDENTIALS.get(role)
    if not cred:
        raise ValueError(f"Unknown role: {role}")
    
    page.goto(f"{BASE_URL}/login")
    page.wait_for_load_state("networkidle")
    
    # Fill login form
    page.fill("#login-email", cred["email"])
    page.fill("#login-password", cred["password"])
    
    # Click Sign In / Login button
    with page.expect_response(lambda r: "/auth/login" in r.url, timeout=10000) as resp_info:
        page.locator('button[type="submit"]').click()
    
    # Wait for navigation away from login
    page.wait_for_timeout(2000)
    page.wait_for_load_state("networkidle")
    return "/login" not in page.url

def get_db_counts():
    async def _query():
        async with AsyncSessionLocal() as session:
            comp_count = await session.scalar(select(func.count(Complaint.complaint_id)))
            dept_count = await session.scalar(select(func.count(Department.department_id)))
            tender_count = await session.scalar(select(func.count(Tender.tender_id)))
            wo_count = await session.scalar(select(func.count(WorkOrder.work_order_id)))
            proj_count = await session.scalar(select(func.count(Project.project_id)))
            user_count = await session.scalar(select(func.count(User.user_id)))
            return {
                "complaints": comp_count,
                "departments": dept_count,
                "tenders": tender_count,
                "work_orders": wo_count,
                "projects": proj_count,
                "users": user_count,
            }
    return asyncio.run(_query())
