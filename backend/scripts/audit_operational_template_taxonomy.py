import asyncio
import os
import sys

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
from sqlalchemy import select, func


async def main():
    print("=" * 80)
    print("FINAL AUDIT: OPERATIONAL TEMPLATES TAXONOMY & STRICT RELATIONAL INTEGRITY")
    print("=" * 80)

    # 1. Run Seed Service to ensure idempotent baseline state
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
        # ----------------------------------------------------------------------
        # 1. TAXONOMY & TEMPLATE COVERAGE MAPPING
        # ----------------------------------------------------------------------
        print("\n1. DATABASE TAXONOMY & TEMPLATE COVERAGE MAPPING:")
        categories = (await db.execute(select(ComplaintCategory))).scalars().all()
        issue_types = (await db.execute(select(ComplaintIssueType))).scalars().all()
        templates = (await db.execute(select(OperationalTemplate))).scalars().all()
        departments = (await db.execute(select(Department))).scalars().all()
        providers = (await db.execute(select(ExecutionProvider))).scalars().all()

        dept_by_id = {d.department_id: d.department_name for d in departments}
        cat_by_id = {c.category_id: c.category_name for c in categories}
        issue_by_id = {i.issue_type_id: i for i in issue_types}

        print(f"   Total Active Categories in DB: {len(categories)}")
        print(f"   Total Active Sub-Issues in DB: {len(issue_types)}")
        print(f"   Total Operational Templates in DB: {len(templates)}")

        dept_template_counts: dict[str, int] = {}
        subissue_template_counts: dict[str, int] = {}
        orphaned_templates = []

        # ----------------------------------------------------------------------
        # 2. RELATIONAL INTEGRITY AUDIT
        # ----------------------------------------------------------------------
        print("\n2. RELATIONAL INTEGRITY AUDIT (DB HARD CONSTRAINTS):")
        for tmpl in templates:
            dept_name = dept_by_id.get(tmpl.department_id, f"Unknown Dept #{tmpl.department_id}")
            dept_template_counts[dept_name] = dept_template_counts.get(dept_name, 0) + 1

            issue = issue_by_id.get(tmpl.issue_type_id)
            if not issue:
                orphaned_templates.append((tmpl.template_code, f"Invalid issue_type_id #{tmpl.issue_type_id}"))
                continue

            subissue_key = f"{dept_name} -> {cat_by_id.get(tmpl.category_id, 'Unknown')} -> {issue.issue_name}"
            subissue_template_counts[subissue_key] = subissue_template_counts.get(subissue_key, 0) + 1

            # Verify relational constraints
            if issue.category_id != tmpl.category_id:
                orphaned_templates.append((tmpl.template_code, f"Mismatch: issue.category_id({issue.category_id}) != tmpl.category_id({tmpl.category_id})"))

        print(f"   Orphaned / Contradictory Templates Found: {len(orphaned_templates)}")
        if orphaned_templates:
            for code, reason in orphaned_templates:
                print(f"     [ERROR] Template {code}: {reason}")
            assert len(orphaned_templates) == 0, "Database contains orphaned/contradictory templates!"

        print("   [PASS] 100% Relational Integrity Verified! Every template is strictly bound to valid category & sub-issue.")

        print("\n   Template Distribution per Department:")
        for dept_name, count in sorted(dept_template_counts.items()):
            print(f"     - {dept_name}: {count} templates")

        print("\n   Sub-Issues Covered:")
        for sub_key, count in sorted(subissue_template_counts.items()):
            print(f"     - {sub_key}: {count} template(s)")

        # ----------------------------------------------------------------------
        # 3. EXECUTION PROVIDER CAPABILITY COMPATIBILITY AUDIT
        # ----------------------------------------------------------------------
        print("\n3. EXECUTION PROVIDER CAPABILITY COMPATIBILITY AUDIT:")
        templates_without_provider = []
        for tmpl in templates:
            dept_providers = [p for p in providers if p.department_id == tmpl.department_id]
            if not dept_providers:
                templates_without_provider.append(tmpl.template_code)

        print(f"   Templates with NO Eligible Provider: {len(templates_without_provider)}")
        assert len(templates_without_provider) == 0, f"Templates found without eligible providers: {templates_without_provider}"
        print("   [PASS] Every operational template has at least one qualified execution provider!")

        # ----------------------------------------------------------------------
        # 4. STRICT API QUERY & ZERO CROSS-CONTAMINATION TEST
        # ----------------------------------------------------------------------
        print("\n4. STRICT API QUERY & ZERO CROSS-CONTAMINATION TEST:")
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            # Test A: Road Pothole Complaint Lookup
            pothole_issue = next(i for i in issue_types if i.issue_name == "Pothole / Road Surface Crater")
            res_pothole = await ac.get(f"/api/v1/work-orders/operational-templates?issueTypeId={pothole_issue.issue_type_id}", headers=headers)
            assert res_pothole.status_code == 200
            pothole_tmpls = res_pothole.json()["data"]
            print(f"   - Pothole Sub-Issue (#{pothole_issue.issue_type_id}) returned {len(pothole_tmpls)} template(s)")
            assert len(pothole_tmpls) == 2, f"Expected 2 pothole templates, got {len(pothole_tmpls)}"

            # Test B: Water Pipeline Leak Lookup
            water_issue = next(i for i in issue_types if i.issue_name == "Clean Water Pipeline Leakage")
            res_water = await ac.get(f"/api/v1/work-orders/operational-templates?issueTypeId={water_issue.issue_type_id}", headers=headers)
            assert res_water.status_code == 200
            water_tmpls = res_water.json()["data"]
            print(f"   - Water Leak Sub-Issue (#{water_issue.issue_type_id}) returned {len(water_tmpls)} template(s)")
            assert len(water_tmpls) == 2, f"Expected 2 water leak templates, got {len(water_tmpls)}"

            # Test C: Mismatched Query (Pothole Issue + Water Category) -> MUST RETURN 0
            water_cat = next(c for c in categories if c.category_name == "Water Supply & Drainage")
            res_mismatch = await ac.get(
                f"/api/v1/work-orders/operational-templates?issueTypeId={pothole_issue.issue_type_id}&categoryId={water_cat.category_id}",
                headers=headers
            )
            assert res_mismatch.status_code == 200
            mismatch_tmpls = res_mismatch.json()["data"]
            print(f"   - Mismatched Query (Pothole Issue + Water Cat) returned {len(mismatch_tmpls)} template(s)")
            assert len(mismatch_tmpls) == 0, f"Cross-contamination detected! Expected 0, got {len(mismatch_tmpls)}"
            print("   [PASS] Strict SQL AND condition verified: zero cross-contamination!")

            # Test D: Incompatible Provider Rejection
            road_asgn = (await db.execute(select(Assignment).where(Assignment.department_id == pothole_issue.category_id))).scalars().first()
            if not road_asgn:
                road_asgn = (await db.execute(select(Assignment))).scalars().first()

            water_ep = next(p for p in providers if p.department_id != road_asgn.department_id)
            res_bad_ep = await ac.post(
                f"/api/v1/assignments/{road_asgn.assignment_id}/work-orders",
                headers=headers,
                json={
                    "executionProviderId": water_ep.user_id,
                    "scheduledDate": "2026-09-01T09:00:00",
                    "completionDeadline": "2026-09-02T09:00:00",
                    "instructions": "Test incompatible assignment rejection",
                }
            )
            assert res_bad_ep.status_code == 400
            print("   [PASS] Server strictly rejected incompatible provider (HTTP 400 Bad Request)!")

    print("\n" + "=" * 80)
    print("FINAL AUDIT COMPLETE: ALL OPERATIONAL TEMPLATE REQUIREMENTS PASSED 100% PERFECTLY!")
    print("=" * 80)


if __name__ == "__main__":
    asyncio.run(main())
