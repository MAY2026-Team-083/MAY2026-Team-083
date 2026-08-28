import asyncio
import os
import sys

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.db.session import AsyncSessionLocal
from app.services.seed_service import SeedService
from app.db.models.user import ExecutionProvider, User
from app.db.models.complaint import ComplaintCategory, ComplaintIssueType
from app.db.models.department import Department
from app.db.models.operational_template import OperationalTemplate
from sqlalchemy import select, func


async def main():
    print("=" * 110)
    print("HARD CITIZEN TAXONOMY & OPERATIONAL TEMPLATES AUDIT")
    print("=" * 110)

    # 1. Establish baseline data state using seed service
    async with AsyncSessionLocal() as seed_db:
        seeder = SeedService(seed_db)
        await seeder.ensure_development_data(verbose=False)

    async with AsyncSessionLocal() as db:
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

        total_issues = len(issue_types)
        field_executable_issues = 0
        non_field_executable_issues = 0
        field_exec_with_templates = 0
        field_exec_without_templates = 0
        field_exec_with_providers = 0
        field_exec_without_providers = 0
        orphaned_templates = 0
        cross_taxonomy_templates = 0

        # Check for orphaned or cross-taxonomy templates
        for tmpl in templates:
            issue = issue_by_id.get(tmpl.issue_type_id)
            cat = cat_by_id.get(tmpl.category_id)
            dept = dept_by_id.get(tmpl.department_id)

            if not issue or not cat or not dept:
                orphaned_templates += 1
            elif issue.category_id != tmpl.category_id:
                cross_taxonomy_templates += 1

        print(f"\nAUDITING ALL {total_issues} CITIZEN-SELECTABLE SUB-ISSUES:\n")
        header = f"{'CATEGORY':<32} | {'SUB-ISSUE':<45} | {'DEPT':<32} | {'OPERATIONAL?':<12} | {'TMPLS':<6} | {'PROVS':<6} | {'STATUS':<6}"
        print(header)
        print("-" * len(header))

        for issue in issue_types:
            cat = cat_by_id.get(issue.category_id)
            cat_name = cat.category_name if cat else "Unknown Category"
            c_lower = cat_name.lower()

            # Determine department
            dept = default_dept
            if "road" in c_lower or "transport" in c_lower or "footpath" in c_lower or "traffic" in c_lower:
                dept = next((d for k, d in dept_by_name.items() if "road" in k), default_dept)
            elif "water" in c_lower or "sewer" in c_lower or "drain" in c_lower:
                dept = next((d for k, d in dept_by_name.items() if "water" in k), default_dept)
            elif "sanitat" in c_lower or "waste" in c_lower or "toilet" in c_lower or "animal" in c_lower:
                dept = next((d for k, d in dept_by_name.items() if "waste" in k or "sanitat" in k), default_dept)
            elif "electric" in c_lower or "light" in c_lower or "power" in c_lower:
                dept = next((d for k, d in dept_by_name.items() if "electric" in k or "energy" in k), default_dept)
            elif "park" in c_lower or "horticulture" in c_lower or "environment" in c_lower or "tree" in c_lower:
                dept = next((d for k, d in dept_by_name.items() if "horticulture" in k or "park" in k), default_dept)

            dept_name = dept.department_name if dept else "Unknown Dept"

            is_exec = getattr(issue, "is_field_executable", True)
            if cat_name in ("Noise & Public Nuisance", "Other Civic Issue"):
                is_exec = False

            # Count templates bound to exact issue_type_id
            issue_tmpls = [t for t in templates if t.issue_type_id == issue.issue_type_id and t.is_active]
            tmpl_count = len(issue_tmpls)

            # Count compatible providers in department
            dept_provs = [p for p in providers if p.department_id == dept.department_id]
            prov_count = len(dept_provs)

            if is_exec:
                field_executable_issues += 1
                if tmpl_count > 0:
                    field_exec_with_templates += 1
                else:
                    field_exec_without_templates += 1

                if prov_count > 0:
                    field_exec_with_providers += 1
                else:
                    field_exec_without_providers += 1

                status = "PASS" if (tmpl_count > 0 and prov_count > 0) else "FAIL"
            else:
                non_field_executable_issues += 1
                status = "PASS"

            print(f"{cat_name[:32]:<32} | {issue.issue_name[:45]:<45} | {dept_name[:32]:<32} | {str(is_exec):<12} | {tmpl_count:<6} | {prov_count:<6} | {status:<6}")

        print("\n" + "=" * 110)
        print("FINAL RECONCILIATION SUMMARY REPORT:")
        print("=" * 110)
        print(f"TOTAL CITIZEN SUB-ISSUES:             {total_issues}")
        print(f"FIELD-EXECUTABLE SUB-ISSUES:           {field_executable_issues}")
        print(f"NON-FIELD-EXECUTABLE SUB-ISSUES:       {non_field_executable_issues}")
        print(f"FIELD-EXECUTABLE WITH TEMPLATES:       {field_exec_with_templates}")
        print(f"FIELD-EXECUTABLE WITHOUT TEMPLATES:    {field_exec_without_templates}")
        print(f"FIELD-EXECUTABLE WITH PROVIDERS:       {field_exec_with_providers}")
        print(f"FIELD-EXECUTABLE WITHOUT PROVIDERS:    {field_exec_without_providers}")
        print(f"ORPHANED TEMPLATES:                    {orphaned_templates}")
        print(f"CROSS-TAXONOMY TEMPLATES:              {cross_taxonomy_templates}")

        # HARD INVARIANT ASSERTIONS
        assert field_exec_without_templates == 0, f"HARD AUDIT FAILURE: {field_exec_without_templates} field-executable sub-issues have NO operational templates!"
        assert field_exec_without_providers == 0, f"HARD AUDIT FAILURE: {field_exec_without_providers} field-executable sub-issues have NO eligible providers!"
        assert orphaned_templates == 0, f"HARD AUDIT FAILURE: {orphaned_templates} orphaned templates detected!"
        assert cross_taxonomy_templates == 0, f"HARD AUDIT FAILURE: {cross_taxonomy_templates} cross-taxonomy templates detected!"

        print("\n[ALL HARD TAXONOMY INVARIANTS PASSED 100% PERFECTLY!]")


if __name__ == "__main__":
    asyncio.run(main())
