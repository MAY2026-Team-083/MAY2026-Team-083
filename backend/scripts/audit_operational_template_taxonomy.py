import asyncio
import os
import sys
from collections import Counter

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from httpx import AsyncClient, ASGITransport
from app.main import app
from app.db.session import AsyncSessionLocal
from app.services.seed_service import SeedService
from app.db.models.user import ExecutionProvider, User
from app.db.models.complaint import ComplaintCategory, ComplaintIssueType, Complaint
from app.db.models.assignment import Assignment
from app.db.models.department import Department
from app.db.models.operational_template import OperationalTemplate
from app.core.security import create_access_token
from sqlalchemy import select


async def main():
    print("=" * 160)
    print("HARD AUDIT: OPERATIONAL TEMPLATE TAXONOMY & EXECUTION COMPATIBILITY MATRIX")
    print("=" * 160)

    # 1. Run Seed Service to test idempotency and baseline state
    async with AsyncSessionLocal() as seed_db:
        seeder = SeedService(seed_db)
        await seeder.ensure_development_data(verbose=False)
        officer = await seed_db.scalar(select(User).where(User.email == "officer.test@civicsaathi.gov.in"))
        assert officer is not None, "Test officer missing"
        officer_user_id = officer.user_id
        officer_role = officer.role.value

    token, _ = create_access_token(user_id=officer_user_id, role=officer_role, session_id="audit_session")
    headers = {"Authorization": f"Bearer {token}"}

    async with AsyncSessionLocal() as db:
        # Load all entities directly from live DB
        categories = (await db.execute(select(ComplaintCategory))).scalars().all()
        issue_types = (await db.execute(select(ComplaintIssueType))).scalars().all()
        templates = (await db.execute(select(OperationalTemplate))).scalars().all()
        departments = (await db.execute(select(Department))).scalars().all()
        providers = (await db.execute(select(ExecutionProvider))).scalars().all()

        dept_by_id = {d.department_id: d for d in departments}
        cat_by_id = {c.category_id: c for c in categories}
        issue_by_id = {i.issue_type_id: i for i in issue_types}
        dept_by_name = {d.department_name.lower(): d for d in departments}
        default_dept = departments[0] if departments else None

        # Hard invariant trackers
        hard_failures = []

        # 1. Duplicate template_code check
        template_codes = [t.template_code for t in templates]
        code_counts = Counter(template_codes)
        for code, count in code_counts.items():
            if count > 1:
                hard_failures.append(f"Duplicate template_code found: {code} (occurs {count} times)")

        # 2. Duplicate active templates for same intended operation (issue_type_id + title)
        op_keys = Counter([(t.issue_type_id, t.title.strip().lower()) for t in templates if t.is_active])
        for (issue_id, title), count in op_keys.items():
            if count > 1:
                hard_failures.append(f"Duplicate active template for same operation: issue_type_id={issue_id}, title='{title}'")

        # 3. Orphaned / relational mismatch checks
        for tmpl in templates:
            issue = issue_by_id.get(tmpl.issue_type_id)
            cat = cat_by_id.get(tmpl.category_id)
            dept = dept_by_id.get(tmpl.department_id)

            if not issue:
                hard_failures.append(f"Orphan template {tmpl.template_code}: invalid issue_type_id #{tmpl.issue_type_id}")
                continue
            if not cat:
                hard_failures.append(f"Orphan template {tmpl.template_code}: invalid category_id #{tmpl.category_id}")
                continue
            if not dept:
                hard_failures.append(f"Orphan template {tmpl.template_code}: invalid department_id #{tmpl.department_id}")
                continue
            if issue.category_id != tmpl.category_id:
                hard_failures.append(f"Relational mismatch for template {tmpl.template_code}: issue.category_id ({issue.category_id}) != tmpl.category_id ({tmpl.category_id})")

        # Helper to determine department for category
        def get_department_for_category(c_name: str) -> Department:
            c_lower = c_name.lower()
            if "road" in c_lower or "transport" in c_lower or "footpath" in c_lower or "traffic" in c_lower or "building" in c_lower or "amenit" in c_lower or "encroach" in c_lower or "noise" in c_lower or "other" in c_lower:
                return next((d for k, d in dept_by_name.items() if "road" in k), default_dept)
            elif "water" in c_lower or "sewer" in c_lower or "drain" in c_lower or "manhole" in c_lower:
                return next((d for k, d in dept_by_name.items() if "water" in k), default_dept)
            elif "sanitat" in c_lower or "waste" in c_lower or "toilet" in c_lower or "animal" in c_lower or "pest" in c_lower:
                return next((d for k, d in dept_by_name.items() if "waste" in k or "sanitat" in k), default_dept)
            elif "electric" in c_lower or "light" in c_lower or "power" in c_lower or "energy" in c_lower:
                return next((d for k, d in dept_by_name.items() if "electric" in k or "energy" in k), default_dept)
            elif "park" in c_lower or "horticulture" in c_lower or "environment" in c_lower or "tree" in c_lower:
                return next((d for k, d in dept_by_name.items() if "horticulture" in k or "park" in k), default_dept)
            return default_dept

        # Print Detailed Taxonomy Audit Table
        print(f"\n{'CATEGORY':<30} | {'SUB-ISSUE':<38} | {'DEPARTMENT':<30} | {'FIELD EXEC':<10} | {'TEMPLATE CODE':<22} | {'TEMPLATE NAME':<35} | {'ACTIVE':<6} | {'PROVIDERS':<9} | {'STATUS':<6}")
        print("-" * 195)

        total_field_exec = 0
        total_non_field_exec = 0
        covered_field_exec = 0

        for issue in issue_types:
            cat = cat_by_id.get(issue.category_id)
            cat_name = cat.category_name if cat else "Unknown"
            dept = get_department_for_category(cat_name)
            dept_name = dept.department_name if dept else "Unknown"
            is_field = bool(issue.is_field_executable)

            issue_tmpls = [t for t in templates if t.issue_type_id == issue.issue_type_id]
            dept_provs = [p for p in providers if p.department_id == dept.department_id]
            prov_count = len(dept_provs)

            if is_field:
                total_field_exec += 1
                if len(issue_tmpls) == 0:
                    hard_failures.append(f"Field-executable issue with 0 templates: '{cat_name}' -> '{issue.issue_name}'")
                    row_status = "FAIL"
                else:
                    covered_field_exec += 1
                    row_status = "PASS"

                for idx, t in enumerate(issue_tmpls):
                    # Check provider eligibility for this template
                    t_provs = [p for p in providers if p.department_id == t.department_id]
                    if len(t_provs) == 0:
                        hard_failures.append(f"Template {t.template_code} has 0 eligible providers in dept #{t.department_id}")
                    
                    t_status = "PASS" if (len(t_provs) > 0 and t.is_active) else "FAIL"
                    prefix_cat = cat_name if idx == 0 else ""
                    prefix_issue = issue.issue_name if idx == 0 else ""
                    prefix_dept = dept_name if idx == 0 else ""
                    prefix_exec = str(is_field) if idx == 0 else ""

                    print(f"{prefix_cat:<30} | {prefix_issue:<38} | {prefix_dept:<30} | {prefix_exec:<10} | {t.template_code:<22} | {t.title[:33]:<35} | {str(t.is_active):<6} | {len(t_provs):<9} | {t_status:<6}")

            else:
                total_non_field_exec += 1
                active_tmpls = [t for t in issue_tmpls if t.is_active]
                if len(active_tmpls) > 0:
                    hard_failures.append(f"Non-field-executable issue has active templates: '{cat_name}' -> '{issue.issue_name}'")
                    row_status = "FAIL"
                else:
                    row_status = "PASS"

                print(f"{cat_name:<30} | {issue.issue_name:<38} | {dept_name:<30} | {str(is_field):<10} | {'NONE':<22} | {'(NON-FIELD EXECUTABLE)':<35} | {'N/A':<6} | {prov_count:<9} | {row_status:<6}")

        print("-" * 195)

        # ----------------------------------------------------------------------
        # COVERAGE MATRIX PER DEPARTMENT
        # ----------------------------------------------------------------------
        print("\n" + "=" * 135)
        print("COVERAGE MATRIX SUMMARY (DEPARTMENT / CATEGORY / SUB-ISSUE LEVEL)")
        print("=" * 135)
        print(f"{'DEPARTMENT':<32} | {'CATEGORY':<30} | {'SUB-ISSUE':<38} | {'FIELD EXEC':<10} | {'TMPL COUNT':<10} | {'PROV COUNT':<10} | {'STATUS':<10}")
        print("-" * 150)

        for issue in issue_types:
            cat = cat_by_id.get(issue.category_id)
            cat_name = cat.category_name if cat else "Unknown"
            dept = get_department_for_category(cat_name)
            dept_name = dept.department_name if dept else "Unknown"
            is_field = bool(issue.is_field_executable)
            issue_tmpls = [t for t in templates if t.issue_type_id == issue.issue_type_id and t.is_active]
            dept_provs = [p for p in providers if p.department_id == dept.department_id]
            
            if is_field:
                matrix_status = "COVERED" if (len(issue_tmpls) >= 1 and len(dept_provs) >= 1) else "GAP"
            else:
                matrix_status = "NON-FIELD"

            print(f"{dept_name:<32} | {cat_name:<30} | {issue.issue_name:<38} | {str(is_field):<10} | {len(issue_tmpls):<10} | {len(dept_provs):<10} | {matrix_status:<10}")

        print("-" * 150)

        # ----------------------------------------------------------------------
        # API STRICT AND INTEGRITY TESTS
        # ----------------------------------------------------------------------
        print("\n" + "=" * 135)
        print("STRICT API QUERY & ZERO CROSS-CONTAMINATION TEST")
        print("=" * 135)
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            pothole_issue = next(i for i in issue_types if i.issue_name == "Pothole / Road Surface Crater")
            res_pothole = await ac.get(f"/api/v1/work-orders/operational-templates?issueTypeId={pothole_issue.issue_type_id}", headers=headers)
            assert res_pothole.status_code == 200
            pothole_tmpls = res_pothole.json()["data"]
            print(f"   [API TEST] Pothole Sub-Issue (#{pothole_issue.issue_type_id}) -> {len(pothole_tmpls)} template(s) returned")
            assert len(pothole_tmpls) >= 1, "Pothole templates missing via API!"

            water_cat = next(c for c in categories if c.category_name == "Water Supply & Drainage")
            res_mismatch = await ac.get(
                f"/api/v1/work-orders/operational-templates?issueTypeId={pothole_issue.issue_type_id}&categoryId={water_cat.category_id}",
                headers=headers
            )
            assert res_mismatch.status_code == 200
            mismatch_tmpls = res_mismatch.json()["data"]
            print(f"   [API TEST] Cross-Contamination Test (Pothole Issue + Water Category) -> {len(mismatch_tmpls)} templates returned")
            assert len(mismatch_tmpls) == 0, f"Cross-contamination detected: {mismatch_tmpls}"
            print("   [PASS] Strict SQL AND condition verified: Zero cross-contamination!")

        # Final Evaluation
        print("\n" + "=" * 135)
        print("FINAL DATA AUDIT TOTALS:")
        print(f"   Total Departments:                    {len(departments)}")
        print(f"   Total Active Categories:              {len(categories)}")
        print(f"   Total Active Sub-Issues:              {len(issue_types)}")
        print(f"   Field-Executable Sub-Issues:          {total_field_exec}")
        print(f"   Non-Field-Executable Sub-Issues:      {total_non_field_exec}")
        print(f"   Total Operational Templates:          {len(templates)}")
        print(f"   Field-Executable with >=1 Template:   {covered_field_exec}/{total_field_exec}")
        print(f"   Hard Failures / Gaps Found:           {len(hard_failures)}")
        print("=" * 135)

        if hard_failures:
            print("\nHARD AUDIT FAILURES DETECTED:")
            for f in hard_failures:
                print(f"  - [FAIL] {f}")
            sys.exit(1)

        print("\n>>> SUCCESS: ALL OPERATIONAL TEMPLATES PASS STRICT HARD AUDIT WITH 100% RELATIONAL INTEGRITY! <<<\n")


if __name__ == "__main__":
    asyncio.run(main())
