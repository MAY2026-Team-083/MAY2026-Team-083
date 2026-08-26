import asyncio
import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

import httpx
from app.main import app

async def verify_complaint_pagination():
    print("============================================================")
    print("CIVICSAATHI SERVER-SIDE COMPLAINT PAGINATION AUTOMATED AUDIT")
    print("============================================================")

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Login as Officer
        off_login = await client.post("/api/v1/auth/login", json={
            "email": "officer.test@civicsaathi.gov.in",
            "password": "TestPass123!"
        })
        assert off_login.status_code == 200, "Officer login failed!"
        off_token = off_login.json()["data"]["accessToken"]
        headers = {"Authorization": f"Bearer {off_token}"}

        # 2. Fetch Page 1 (pageSize=6)
        p1_res = await client.get("/api/v1/complaints?page=1&pageSize=6", headers=headers)
        assert p1_res.status_code == 200, f"Page 1 request failed: {p1_res.text}"
        p1_data = p1_res.json()
        p1_items = p1_data["data"]
        p1_meta = p1_data["meta"]
        total_items = p1_meta["totalItems"]
        total_pages = p1_meta["totalPages"]

        print(f"\n1. UNFILTERED PAGINATION BASELINE:")
        print(f"   - Total Complaints in Database: {total_items}")
        print(f"   - Page Size: {p1_meta['pageSize']}")
        print(f"   - Total Pages Calculated: {total_pages}")
        print(f"   - Page 1 Items Returned: {len(p1_items)}")

        p1_ids = [c["complaintId"] for c in p1_items]
        p1_dockets = [c["docketNumber"] for c in p1_items]
        print(f"   - Page 1 Dockets: {p1_dockets[:3]}... ({len(p1_dockets)} items)")

        # 3. Fetch Page 2 (pageSize=6)
        p2_res = await client.get("/api/v1/complaints?page=2&pageSize=6", headers=headers)
        assert p2_res.status_code == 200
        p2_items = p2_res.json()["data"]
        p2_ids = [c["complaintId"] for c in p2_items]
        p2_dockets = [c["docketNumber"] for c in p2_items]
        print(f"\n2. PAGE 2 FETCH (?page=2&pageSize=6):")
        print(f"   - Page 2 Items Returned: {len(p2_items)}")
        print(f"   - Page 2 Dockets: {p2_dockets[:3]}... ({len(p2_dockets)} items)")

        # Verify Page 1 vs Page 2 items differ completely
        p1_set = set(p1_ids)
        p2_set = set(p2_ids)
        overlap_1_2 = p1_set.intersection(p2_set)
        assert len(overlap_1_2) == 0, f"Overlap detected between Page 1 and Page 2: {overlap_1_2}"
        print("   - [PASS] Zero overlap between Page 1 and Page 2!")

        # 4. Fetch Page 3 (pageSize=6)
        p3_res = await client.get("/api/v1/complaints?page=3&pageSize=6", headers=headers)
        assert p3_res.status_code == 200
        p3_items = p3_res.json()["data"]
        p3_ids = [c["complaintId"] for c in p3_items]
        p3_dockets = [c["docketNumber"] for c in p3_items]
        print(f"\n3. PAGE 3 FETCH (?page=3&pageSize=6):")
        print(f"   - Page 3 Items Returned: {len(p3_items)}")
        print(f"   - Page 3 Dockets: {p3_dockets[:3]}... ({len(p3_dockets)} items)")

        p3_set = set(p3_ids)
        overlap_2_3 = p2_set.intersection(p3_set)
        assert len(overlap_2_3) == 0, f"Overlap detected between Page 2 and Page 3: {overlap_2_3}"
        print("   - [PASS] Zero overlap between Page 2 and Page 3!")

        # 5. Fetch All Pages and Verify Complete Partition Invariant
        all_fetched_ids = []
        for p in range(1, total_pages + 1):
            p_res = await client.get(f"/api/v1/complaints?page={p}&pageSize=6", headers=headers)
            assert p_res.status_code == 200
            p_items = p_res.json()["data"]
            all_fetched_ids.extend([c["complaintId"] for c in p_items])

        assert len(all_fetched_ids) == total_items, f"Fetched total ({len(all_fetched_ids)}) != Database total ({total_items})"
        assert len(set(all_fetched_ids)) == total_items, "Duplicate IDs found across paginated queries!"
        print(f"\n4. ALL {total_pages} PAGES EXHAUSTIVE PARALLEL AUDIT:")
        print(f"   - Total Records Retrieved Across Pages: {len(all_fetched_ids)} / {total_items}")
        print("   - [PASS] 100% Unique Partition Invariant Verified across all pages!")

        # 6. Filtered Pagination Audit (status=ASSIGNED&pageSize=6)
        filt_p1_res = await client.get("/api/v1/complaints?status=ASSIGNED&page=1&pageSize=6", headers=headers)
        assert filt_p1_res.status_code == 200
        filt_p1_data = filt_p1_res.json()
        filt_total = filt_p1_data["meta"]["totalItems"]
        filt_pages = filt_p1_data["meta"]["totalPages"]

        print(f"\n5. FILTERED PAGINATION AUDIT (status=ASSIGNED):")
        print(f"   - Total Matching ASSIGNED Complaints: {filt_total}")
        print(f"   - Total Filtered Pages: {filt_pages}")

        if filt_pages > 1:
            filt_p2_res = await client.get("/api/v1/complaints?status=ASSIGNED&page=2&pageSize=6", headers=headers)
            assert filt_p2_res.status_code == 200
            filt_p1_ids = {c["complaintId"] for c in filt_p1_data["data"]}
            filt_p2_ids = {c["complaintId"] for c in filt_p2_res.json()["data"]}
            assert len(filt_p1_ids.intersection(filt_p2_ids)) == 0
            print("   - [PASS] Filtered Page 1 and Page 2 contain distinct matching records!")

        # 7. Search + Pagination Audit (search=road&pageSize=6)
        search_p1_res = await client.get("/api/v1/complaints?search=road&page=1&pageSize=6", headers=headers)
        assert search_p1_res.status_code == 200
        search_meta = search_p1_res.json()["meta"]
        print(f"\n6. SEARCH + PAGINATION AUDIT (search='road'):")
        print(f"   - Total Search Matches: {search_meta['totalItems']}")
        print(f"   - Search Page 1 Count: {len(search_p1_res.json()['data'])}")

        # 8. Boundary & Alias Parameters Audit
        # Page 0 should be sanitized to Page 1
        p0_res = await client.get("/api/v1/complaints?page=0&pageSize=6", headers=headers)
        assert p0_res.status_code == 200
        assert p0_res.json()["meta"]["page"] == 1
        print("\n7. BOUNDARY & PARAMETER ALIASES AUDIT:")
        print("   - ?page=0 Sanitization -> Page 1 (PASSED)")

        # Negative page should be sanitized to Page 1
        p_neg_res = await client.get("/api/v1/complaints?page=-5&pageSize=6", headers=headers)
        assert p_neg_res.status_code == 200
        assert p_neg_res.json()["meta"]["page"] == 1
        print("   - ?page=-5 Sanitization -> Page 1 (PASSED)")

        # page_size snake_case alias
        alias_res = await client.get("/api/v1/complaints?page=1&page_size=6", headers=headers)
        assert alias_res.status_code == 200
        assert alias_res.json()["meta"]["pageSize"] == 6
        print("   - ?page_size=6 snake_case alias -> pageSize=6 (PASSED)")

        # limit alias
        limit_res = await client.get("/api/v1/complaints?page=1&limit=6", headers=headers)
        assert limit_res.status_code == 200
        assert limit_res.json()["meta"]["pageSize"] == 6
        print("   - ?limit=6 alias -> pageSize=6 (PASSED)")

        print("\n============================================================")
        print("SERVER-SIDE COMPLAINT PAGINATION PASSED PERFECTLY 100%!")
        print("============================================================")

if __name__ == "__main__":
    asyncio.run(verify_complaint_pagination())
