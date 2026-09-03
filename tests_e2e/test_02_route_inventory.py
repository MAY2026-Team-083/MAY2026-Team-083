"""Phase 2 & 3: Complete Route Inventory & RBAC Enforcement Tests."""

import sys
import os
import time
from playwright.sync_api import sync_playwright
from .helpers import BASE_URL, CREDENTIALS, TelemetryCollector, login_user

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)

PUBLIC_ROUTES = [
    ("/", "Landing"),
    ("/login", "Login"),
    ("/register", "Register"),
    ("/forgot-password", "Forgot Password"),
    ("/track", "Track"),
    ("/terms", "Terms"),
    ("/privacy", "Privacy"),
    ("/execution-provider/agreement", "Agreement"),
    ("/execution-provider/compliance", "Compliance"),
    ("/nonexistent-404-check", "NotFound"),
]

ROLE_ALLOWED_ROUTES = {
    "CITIZEN": [
        "/dashboard",
        "/complaints",
        "/complaints/new",
        "/track",
        "/tenders",
        "/projects",
        "/notifications",
        "/profile",
    ],
    "DEPARTMENT_OFFICER": [
        "/dashboard",
        "/complaints",
        "/work-orders",
        "/work-orders/new",
        "/work-orders/batches",
        "/tenders",
        "/projects",
        "/notifications",
        "/profile",
    ],
    "EXECUTION_PROVIDER": [
        "/dashboard",
        "/vendor/dashboard",
        "/work-orders",
        "/projects",
        "/tenders",
        "/notifications",
        "/profile",
    ],
    "GOVERNMENT_ANALYST": [
        "/analytics",
        "/departments",
        "/departments/new",
        "/reports",
        "/report-schedules",
        "/escalations",
        "/sla-policies",
        "/tenders",
        "/projects",
        "/complaints",
        "/work-orders",
        "/notifications",
        "/profile",
    ],
}

ROLE_BLOCKED_ROUTES = {
    "CITIZEN": [
        "/work-orders/new",
        "/departments/new",
        "/analytics",
        "/reports",
        "/escalations",
        "/sla-policies",
    ],
    "EXECUTION_PROVIDER": [
        "/complaints/new",
        "/departments/new",
        "/analytics",
        "/reports",
    ],
}

def test_route_inventory():
    telemetry = TelemetryCollector()
    results = {"public": {}, "allowed": {}, "rbac_blocked": {}}
    
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        
        # 1. Public Routes Verification
        context = browser.new_context()
        page = context.new_page()
        telemetry.attach_to_page(page)
        
        for path, name in PUBLIC_ROUTES:
            url = f"{BASE_URL}{path}"
            page.goto(url)
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(500)
            
            # Check for catastrophic render failure (blank screen / unhandled react error)
            body_text = page.locator("body").inner_text()
            assert len(body_text.strip()) > 0, f"Blank page detected at {url}"
            assert "An unexpected rendering error" not in body_text, f"Crash detected at {url}"
            results["public"][path] = "PASS"
            print(f"[PUBLIC ROUTE] {path:<30} -> PASS (Rendered)", flush=True)
        
        context.close()
        
        # 2. Role Allowed Routes Verification
        for role, allowed_paths in ROLE_ALLOWED_ROUTES.items():
            print(f"\n--- Testing Allowed Routes for {role} ---", flush=True)
            context = browser.new_context()
            page = context.new_page()
            telemetry.attach_to_page(page)
            
            assert login_user(page, role), f"Login failed for {role}"
            
            for path in allowed_paths:
                url = f"{BASE_URL}{path}"
                page.goto(url)
                page.wait_for_load_state("networkidle")
                page.wait_for_timeout(800)
                
                body_text = page.locator("body").inner_text()
                assert len(body_text.strip()) > 0, f"Blank page for {role} at {url}"
                assert "An unexpected rendering error" not in body_text, f"Crash for {role} at {url}"
                assert "/login" not in page.url, f"Unexpected redirect to login for {role} at {url}"
                
                results["allowed"][f"{role}:{path}"] = "PASS"
                print(f"[{role}] {path:<28} -> PASS (Rendered: {page.url})", flush=True)
                
            # 3. RBAC Blocked Routes Verification
            blocked_paths = ROLE_BLOCKED_ROUTES.get(role, [])
            for path in blocked_paths:
                url = f"{BASE_URL}{path}"
                page.goto(url)
                page.wait_for_load_state("networkidle")
                page.wait_for_timeout(500)
                
                # Should redirect to /forbidden or /dashboard or show Forbidden
                body_text = page.locator("body").inner_text()
                is_blocked = "/forbidden" in page.url or "Access Restricted" in body_text or "403" in body_text or page.url != url
                assert is_blocked, f"RBAC Leak: {role} accessed forbidden route {url}"
                results["rbac_blocked"][f"{role}:{path}"] = "PASS"
                print(f"[RBAC BLOCK] [{role}] {path:<24} -> BLOCKED (Protected: {page.url})", flush=True)
                
            context.close()
            
        browser.close()
        
    return results

if __name__ == "__main__":
    res = test_route_inventory()
    print("\nRoute Inventory & RBAC Verification Complete!")
