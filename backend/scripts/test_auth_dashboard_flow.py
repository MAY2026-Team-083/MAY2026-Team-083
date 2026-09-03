"""
Diagnostic script to test backend authentication & dashboard API endpoints end-to-end.
"""
import asyncio
import sys
from httpx import AsyncClient, ASGITransport

sys.path.insert(0, ".")

from app.main import app
from app.services.seed_service import DEFAULT_DEVELOPMENT_PASSWORD

USERS_TO_TEST = [
    "citizen.test@civicsaathi.gov.in",
    "officer.test@civicsaathi.gov.in",
    "provider.test@civicsaathi.gov.in",
    "analyst.test@civicsaathi.gov.in",
]

# Endpoints triggered when users navigate to dashboard / app shell
ENDPOINTS_TO_CHECK = [
    # Top navbar / Notification context / Profile drawer
    ("GET", "/api/v1/notifications/unread-count"),
    ("GET", "/api/v1/notifications/summary"),
    ("GET", "/api/v1/users/me"),
    ("GET", "/api/v1/users/me/stats"),
    ("GET", "/api/v1/users/me/activity"),
    ("GET", "/api/v1/users/me/permissions"),
    ("GET", "/api/v1/auth/me"),
    # Citizen Dashboard endpoints
    ("GET", "/api/v1/complaints/dashboard/summary"),
    ("GET", "/api/v1/complaints?limit=5"),
    # Officer Dashboard endpoints
    ("GET", "/api/v1/complaints/dashboard/officer-summary"),
    ("GET", "/api/v1/complaints/analytics/volume"),
    ("GET", "/api/v1/complaints?limit=10&priority=CRITICAL&priority=HIGH"),
    # Provider Dashboard endpoints
    ("GET", "/api/v1/work-orders/dashboard/summary"),
    ("GET", "/api/v1/work-orders?limit=5"),
    # Analyst endpoints
    ("GET", "/api/v1/analytics/overview"),
    ("GET", "/api/v1/analytics/departments"),
]

async def main():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        for email in USERS_TO_TEST:
            print("=" * 80)
            print(f"TESTING LOGIN & DASHBOARD FOR: {email}")
            print("=" * 80)

            # 1. Login
            login_payload = {"email": email, "password": DEFAULT_DEVELOPMENT_PASSWORD}
            resp = await client.post("/api/v1/auth/login", json=login_payload)
            print(f"POST /api/v1/auth/login -> Status: {resp.status_code}")
            if resp.status_code != 200:
                print(f"Login failed: {resp.text}")
                continue

            data = resp.json().get("data", {})
            access_token = data.get("accessToken")
            refresh_token = data.get("refreshToken")
            user_obj = data.get("user", {})
            print(f"User Role: {user_obj.get('role')}, mustChangePassword: {user_obj.get('mustChangePassword')}")
            print(f"Access Token length: {len(access_token) if access_token else 0}")

            headers = {"Authorization": f"Bearer {access_token}"}

            # 2. Test endpoints
            for method, path in ENDPOINTS_TO_CHECK:
                if method == "GET":
                    r = await client.get(path, headers=headers)
                elif method == "POST":
                    r = await client.post(path, headers=headers)
                
                status_icon = "[OK]" if r.status_code in (200, 201, 204) else ("[RBAC 403]" if r.status_code == 403 else f"[FAIL {r.status_code}]")
                print(f"  {status_icon:<10} {method} {path:<50} -> {r.status_code}")
                if r.status_code == 401:
                    print(f"     401 ERROR DETAIL: {r.text}")
                elif r.status_code >= 500:
                    print(f"     500 ERROR DETAIL: {r.text}")

if __name__ == "__main__":
    asyncio.run(main())
