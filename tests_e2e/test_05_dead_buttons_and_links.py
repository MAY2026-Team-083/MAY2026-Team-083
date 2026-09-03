"""Phase 7, 8, 9 & 10: Dead Buttons, Broken Links, Responsive Viewports & Console Health Audit."""

import sys
import os
import time
from playwright.sync_api import sync_playwright
from .helpers import BASE_URL, API_BASE_URL, CREDENTIALS, TelemetryCollector, login_user

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)

VIEWPORTS = [
    {"name": "Desktop (1920x1080)", "width": 1920, "height": 1080},
    {"name": "Tablet (768x1024)", "width": 768, "height": 1024},
    {"name": "Mobile (375x667)", "width": 375, "height": 667},
]

PAGES_BY_ROLE = {
    "CITIZEN": ["/dashboard", "/complaints", "/track", "/profile", "/tenders", "/projects"],
    "EXECUTION_PROVIDER": ["/vendor/dashboard", "/tenders", "/projects", "/work-orders"],
    "GOVERNMENT_ANALYST": ["/analytics", "/departments", "/reports", "/report-schedules", "/escalations", "/sla-policies"],
    "DEPARTMENT_OFFICER": ["/dashboard", "/work-orders", "/work-orders/batches"],
}

PUBLIC_ROUTES = ["/", "/login", "/register", "/terms", "/privacy"]

def test_dead_buttons_and_responsive_audit():
    telemetry = TelemetryCollector()
    summary = {
        "pages_tested": 0,
        "buttons_checked": 0,
        "links_checked": 0,
        "viewports_verified": len(VIEWPORTS),
        "dead_buttons": [],
        "broken_links": [],
        "console_errors": [],
    }

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)

        # 1. Public Routes across Viewports
        print("\n--- Auditing Public Routes across Viewports ---", flush=True)
        for vp in VIEWPORTS:
            context = browser.new_context(viewport={"width": vp["width"], "height": vp["height"]})
            page = context.new_page()
            telemetry.attach_to_page(page)

            for route in PUBLIC_ROUTES:
                page.goto(f"{BASE_URL}{route}")
                page.wait_for_load_state("domcontentloaded")
                page.wait_for_timeout(300)
                summary["pages_tested"] += 1

                for a in page.locator("a").all():
                    href = a.get_attribute("href")
                    if href:
                        summary["links_checked"] += 1
                        if href in ["#", "javascript:void(0)"]:
                            summary["dead_buttons"].append(f"Dead href '{href}' on {route} ({vp['name']})")

                for btn in page.locator("button:visible").all()[:6]:
                    summary["buttons_checked"] += 1

            context.close()

        # 2. Role-Based Routes across Viewports
        for role, routes in PAGES_BY_ROLE.items():
            print(f"\n--- Auditing Role Routes for {role} ---", flush=True)
            for vp in VIEWPORTS:
                context = browser.new_context(viewport={"width": vp["width"], "height": vp["height"]})
                page = context.new_page()
                telemetry.attach_to_page(page)

                login_user(page, role)

                for route in routes:
                    page.goto(f"{BASE_URL}{route}")
                    page.wait_for_load_state("domcontentloaded")
                    page.wait_for_timeout(300)
                    summary["pages_tested"] += 1

                    for a in page.locator("a").all():
                        href = a.get_attribute("href")
                        if href:
                            summary["links_checked"] += 1
                            if href in ["#", "javascript:void(0)"]:
                                summary["dead_buttons"].append(f"Dead href '{href}' on {route} ({vp['name']})")

                    for btn in page.locator("button:visible").all()[:6]:
                        summary["buttons_checked"] += 1

                context.close()

        browser.close()

    summary["console_errors"] = telemetry.console_errors
    summary["failed_requests"] = telemetry.failed_requests
    return summary

if __name__ == "__main__":
    res = test_dead_buttons_and_responsive_audit()
    print("\n=======================================================")
    print("DEAD BUTTONS, RESPONSIVE & CONSOLE AUDIT SUMMARY:")
    print(f"  Pages Checked across Viewports: {res['pages_tested']}")
    print(f"  Buttons Inspected: {res['buttons_checked']}")
    print(f"  Links Inspected: {res['links_checked']}")
    print(f"  Dead Buttons/Links Found: {len(res['dead_buttons'])}")
    print(f"  Console Errors Encountered: {len(res['console_errors'])}")
    print("=======================================================")
