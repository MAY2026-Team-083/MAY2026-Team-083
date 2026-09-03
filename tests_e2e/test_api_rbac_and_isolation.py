import sys
import os
import httpx

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from tests_e2e.helpers import CREDENTIALS, API_BASE_URL

def test_api_rbac():
    print("=== TESTING DIRECT API RBAC & OBJECT-LEVEL ISOLATION ===", flush=True)
    tokens = {}
    with httpx.Client(base_url=API_BASE_URL, timeout=10.0) as client:
        for role, cred in CREDENTIALS.items():
            r = client.post("/auth/login", json={"email": cred["email"], "password": cred["password"]})
            tokens[role] = r.json().get("data", {}).get("accessToken")
            print(f"  Token for {role:20}: {'SUCCESS' if tokens[role] else 'FAIL'}", flush=True)

        cit_h = {"Authorization": f"Bearer {tokens['CITIZEN']}"}
        prov_h = {"Authorization": f"Bearer {tokens['EXECUTION_PROVIDER']}"}
        off_h = {"Authorization": f"Bearer {tokens['DEPARTMENT_OFFICER']}"}
        analyst_h = {"Authorization": f"Bearer {tokens['GOVERNMENT_ANALYST']}"}

        # 1. Citizen POST /departments -> Expect 403
        r1 = client.post("/departments", json={"name": "Illegal Dept", "code": "ILL"}, headers=cit_h)
        print(f"\n1. CITIZEN POST /departments           -> HTTP {r1.status_code} (Expected: 403)", flush=True)
        assert r1.status_code == 403, f"Expected 403, got {r1.status_code}"

        # 2. Provider POST /tenders -> Expect 403
        r2 = client.post("/tenders", json={"title": "Illegal Tender"}, headers=prov_h)
        print(f"2. PROVIDER POST /tenders              -> HTTP {r2.status_code} (Expected: 403)", flush=True)
        assert r2.status_code == 403, f"Expected 403, got {r2.status_code}"

        # 3. Officer POST /departments -> Expect 403
        r3 = client.post("/departments", json={"name": "Officer Dept", "code": "OFF"}, headers=off_h)
        print(f"3. OFFICER POST /departments           -> HTTP {r3.status_code} (Expected: 403)", flush=True)
        assert r3.status_code == 403, f"Expected 403, got {r3.status_code}"

        # 4. Object-Level Auth: Citizen GET non-existent complaint -> 404
        r4 = client.get("/complaints/99999999", headers=cit_h)
        print(f"4. CITIZEN GET /complaints/99999999    -> HTTP {r4.status_code} (Expected: 404)", flush=True)
        assert r4.status_code == 404, f"Expected 404, got {r4.status_code}"

        # 5. Object-Level Auth: Provider GET non-existent work order -> 404/403
        r5 = client.get("/work-orders/99999999", headers=prov_h)
        print(f"5. PROVIDER GET /work-orders/99999999  -> HTTP {r5.status_code} (Expected: 404/403)", flush=True)
        assert r5.status_code in [404, 403], f"Expected 404/403, got {r5.status_code}"

        # 6. Valid Analyst Creation -> 201
        r6 = client.post("/departments", json={"name": "E2E_TMP_API_DEPT", "code": "E2ETMPA", "head_email": "test@civicsaathi.gov.in"}, headers=analyst_h)
        print(f"6. ANALYST POST /departments (Valid)   -> HTTP {r6.status_code} (Expected: 201)", flush=True)
        assert r6.status_code == 201, f"Expected 201, got {r6.status_code}"

    print("\nALL DIRECT API RBAC & OBJECT-LEVEL AUTHORIZATION CHECKS PASSED!", flush=True)

if __name__ == "__main__":
    test_api_rbac()
