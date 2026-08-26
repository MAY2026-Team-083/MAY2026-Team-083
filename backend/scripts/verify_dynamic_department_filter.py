import asyncio
import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

import httpx
from app.main import app
from app.db.session import AsyncSessionLocal
from app.db.models.department import Department
from sqlalchemy import select

async def verify_dynamic_department():
    print("============================================================")
    print("CIVICSAATHI DYNAMIC DATABASE-DRIVEN DEPARTMENT FILTER TEST")
    print("============================================================")

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        # Officer Login
        login_res = await client.post("/api/v1/auth/login", json={
            "email": "officer.test@civicsaathi.gov.in",
            "password": "TestPass123!"
        })
        token = login_res.json()["data"]["accessToken"]
        headers = {"Authorization": f"Bearer {token}"}

        # 1. Fetch initial department options from backend API
        options_res = await client.get("/api/v1/departments/options", headers=headers)
        initial_depts = options_res.json()["data"]
        initial_names = [d["departmentName"] for d in initial_depts]

        print("\n1. Initial Database Departments returned by GET /api/v1/departments/options:")
        for name in initial_names:
            print(f"   - {name}")

        temp_dept_name = "Test Dynamic Smart Utilities Dept"

        # 2. Dynamically Insert New Department into Database via DepartmentService
        from app.core.cache import invalidate_prefix, reference_data_cache
        async with AsyncSessionLocal() as session:
            new_dept = Department(
                department_name=temp_dept_name,
                description="Temporary dynamic test department for UI verification",
                contact_number="+91 99999 88888"
            )
            session.add(new_dept)
            await session.commit()
            temp_dept_id = new_dept.department_id
            invalidate_prefix(reference_data_cache, "departments")


        try:
            print(f"\n2. Dynamically inserted new department #{temp_dept_id}: '{temp_dept_name}' into DB.")

            # 3. Verify backend API automatically includes new department
            updated_res = await client.get("/api/v1/departments/options", headers=headers)
            updated_depts = updated_res.json()["data"]
            updated_names = [d["departmentName"] for d in updated_depts]

            assert temp_dept_name in updated_names, f"New department '{temp_dept_name}' was NOT found in API output!"
            print(f"   [PASS] New department '{temp_dept_name}' AUTOMATICALLY appeared in GET /api/v1/departments/options!")

            # 4. Filter complaints by new department
            filter_res = await client.get(f"/api/v1/complaints?department={temp_dept_name}", headers=headers)
            filtered_items = filter_res.json()["data"]
            print(f"   [PASS] Filtering complaints by '{temp_dept_name}' executed cleanly and returned {len(filtered_items)} items.")

        finally:
            # 5. Clean up temporary test department
            async with AsyncSessionLocal() as session:
                stmt_del = select(Department).where(Department.department_id == temp_dept_id)
                dept_obj = (await session.execute(stmt_del)).scalar_one_or_none()
                if dept_obj:
                    await session.delete(dept_obj)
                    await session.commit()
                    invalidate_prefix(reference_data_cache, "departments")
            print(f"\n3. Rolled back temporary department #{temp_dept_id} from database.")


        # 6. Verify API output returned to original state
        final_res = await client.get("/api/v1/departments/options", headers=headers)
        final_names = [d["departmentName"] for d in final_res.json()["data"]]
        assert temp_dept_name not in final_names, f"Department '{temp_dept_name}' still present after cleanup!"
        print(f"   [PASS] API options output cleanly returned to baseline ({len(final_names)} departments).")

        print("\n============================================================")
        print("DYNAMIC DATABASE-DRIVEN DEPARTMENT FILTER TEST PASSED 100%!")
        print("============================================================")

if __name__ == "__main__":
    asyncio.run(verify_dynamic_department())
