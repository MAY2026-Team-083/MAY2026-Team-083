"""Phase 1: Application Bootstrap & Authentication Tests."""

import sys
import os
import time
import pytest
from playwright.sync_api import sync_playwright
from .helpers import BASE_URL, API_BASE_URL, CREDENTIALS, TelemetryCollector, login_user

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)

def test_bootstrap_and_login_all_roles():
    telemetry = TelemetryCollector()
    results = {}
    
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        
        # 1. Test unauthenticated access to protected route redirects to login
        context = browser.new_context()
        page = context.new_page()
        telemetry.attach_to_page(page)
        
        page.goto(f"{BASE_URL}/dashboard")
        page.wait_for_load_state("networkidle")
        assert "/login" in page.url or page.locator('input[type="email"]').count() > 0, "Unauthenticated access should redirect to login"
        results["unauthenticated_redirect"] = "PASS"
        context.close()
        
        # 2. Test login and token persistence for all 5 roles
        for role, cred in CREDENTIALS.items():
            print(f"Testing login for {role} ({cred['email']})...", flush=True)
            context = browser.new_context()
            page = context.new_page()
            telemetry.attach_to_page(page)
            
            success = login_user(page, role)
            assert success, f"Login failed for role {role} ({cred['email']})"
            print(f"  -> Landed at URL: {page.url}", flush=True)
            
            # Verify session persists across hard reload
            page.reload()
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(1000)
            assert "/login" not in page.url, f"Session lost after reload for role {role}"
            print(f"  -> Session persisted for {role} at {page.url}", flush=True)
            
            results[f"login_{role}"] = "PASS"
            context.close()
            
        browser.close()
        
    return results

if __name__ == "__main__":
    res = test_bootstrap_and_login_all_roles()
    print("Bootstrap & Auth Results:", res)
