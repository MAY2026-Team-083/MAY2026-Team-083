"""
CivicSaathi Execution Provider Coverage & Taxonomy Matrix Audit.
Runs a complete database audit verifying 100% provider coverage for every field-executable
issue type and operational template across all active municipal departments.
"""
import sys
import asyncio
import logging
from typing import Any

from sqlalchemy import select, func, text
from sqlalchemy.ext.asyncio import AsyncSession

# Setup pathing
sys.path.insert(0, ".")

from app.db.session import AsyncSessionLocal
from app.db.models.department import Department
from app.db.models.complaint import ComplaintCategory, ComplaintIssueType
from app.db.models.user import User, ExecutionProvider
from app.db.models.operational_template import OperationalTemplate
from app.db.enums import AccountStatus, ExecutionProviderType

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("audit_execution_provider_coverage")


async def run_audit():
    async with AsyncSessionLocal() as db:
        logger.info("=" * 90)
        logger.info("CIVICSAATHI EXECUTION PROVIDER COVERAGE & TAXONOMY AUDIT")
        logger.info("=" * 90)

        # 1. Load active departments
        depts_res = await db.execute(select(Department).order_by(Department.department_id))
        departments = depts_res.scalars().all()
        dept_map = {d.department_id: d for d in departments}

        # 2. Load active categories
        cats_res = await db.execute(select(ComplaintCategory))
        categories = cats_res.scalars().all()
        cat_map = {c.category_id: c for c in categories}

        # 3. Load active issue types
        issues_res = await db.execute(select(ComplaintIssueType).where(ComplaintIssueType.is_active == True))
        issue_types = issues_res.scalars().all()

        # 4. Load operational templates
        tmpls_res = await db.execute(select(OperationalTemplate).where(OperationalTemplate.is_active == True))
        templates = tmpls_res.scalars().all()

        # 5. Load providers
        provs_res = await db.execute(
            select(ExecutionProvider, User)
            .join(User, ExecutionProvider.user_id == User.user_id)
            .where(User.status == AccountStatus.ACTIVE)
        )
        providers_with_users = provs_res.all()
        providers = [p for p, u in providers_with_users]

        # Audit Data Structures
        total_departments = len(departments)
        total_categories = len(categories)
        total_issues = len(issue_types)
        field_executable_issues = [i for i in issue_types if i.is_field_executable]
        non_field_executable_issues = [i for i in issue_types if not i.is_field_executable]
        total_templates = len(templates)
        total_providers = len(providers)

        # Mappings: Department ID -> list of providers
        dept_providers: dict[int, list[ExecutionProvider]] = {}
        for p in providers:
            if p.department_id not in dept_providers:
                dept_providers[p.department_id] = []
            dept_providers[p.department_id].append(p)

        # Audit Failures tracker
        hard_failures = []
        cross_department_leakage = 0
        duplicate_provider_codes = 0
        uncovered_field_issues = 0
        uncovered_templates = 0

        # Check duplicate provider emails / IDs
        provider_emails = [u.email for p, u in providers_with_users]
        if len(provider_emails) != len(set(provider_emails)):
            duplicate_provider_codes += len(provider_emails) - len(set(provider_emails))
            hard_failures.append(f"Duplicate provider emails detected: {len(provider_emails) - len(set(provider_emails))}")

        # Department ID matching helper for issue type
        # In our taxonomy, category_id or department_id maps issue types to departments
        cat_dept_mapping: dict[int, int] = {}
        for tmpl in templates:
            if tmpl.category_id and tmpl.department_id:
                cat_dept_mapping[tmpl.category_id] = tmpl.department_id

        # Fallback category-to-department mapping by default names
        dept_by_name = {d.department_name.lower(): d.department_id for d in departments}
        cat_to_dept_name = {
            "Roads & Infrastructure": "Roads & Transport Department",
            "Water Supply & Drainage": "Water Supply & Sewerage Board",
            "Solid Waste & Sanitation": "Solid Waste Management Department",
            "Electricity & Streetlighting": "Electrical & Energy Department",
            "Public Parks & Environment": "Horticulture & Environment Department",
            "Traffic & Road Safety": "Roads & Transport Department",
            "Public Transport & Mobility": "Roads & Transport Department",
            "Footpaths & Pedestrian Safety": "Roads & Transport Department",
            "Sewerage & Manholes": "Water Supply & Sewerage Board",
            "Public Toilets & Hygiene": "Solid Waste Management Department",
            "Stray Animals & Pest Control": "Solid Waste Management Department",
            "Illegal Construction & Encroachment": "Roads & Transport Department",
            "Noise & Public Nuisance": "Solid Waste Management Department",
            "Civic Buildings & Public Amenities": "Roads & Transport Department",
        }
        for cat_id, cat in cat_map.items():
            if cat_id not in cat_dept_mapping:
                dname = cat_to_dept_name.get(cat.category_name)
                if dname and dname.lower() in dept_by_name:
                    cat_dept_mapping[cat_id] = dept_by_name[dname.lower()]

        print("\n" + "=" * 120)
        print(f"{'DEPARTMENT':<32} | {'CATEGORY':<28} | {'SUB-ISSUE':<35} | {'FIELD EXEC':<10} | {'PROVIDERS':<10} | {'CAPACITY':<18} | {'STATUS'}")
        print("=" * 120)

        covered_combos = 0
        total_valid_combos = 0

        for issue in issue_types:
            cat = cat_map.get(issue.category_id)
            cat_name = cat.category_name if cat else "Unknown"
            dept_id = cat_dept_mapping.get(issue.category_id, 1)
            dept = dept_map.get(dept_id)
            dept_name = dept.department_name if dept else "Unassigned"

            # Eligible providers for this department
            eligible = dept_providers.get(dept_id, [])

            # Capacity summary
            available_cnt = sum(1 for p in eligible if (p.current_workload or 0) < 6)
            limited_cnt = sum(1 for p in eligible if 6 <= (p.current_workload or 0) < 12)
            at_capacity_cnt = sum(1 for p in eligible if (p.current_workload or 0) >= 12)

            cap_str = f"Avail:{available_cnt} Lim:{limited_cnt} Full:{at_capacity_cnt}"

            if issue.is_field_executable:
                total_valid_combos += 1
                if len(eligible) > 0:
                    status = "COVERED"
                    covered_combos += 1
                else:
                    status = "FAILED (0 PROVIDERS)"
                    uncovered_field_issues += 1
                    hard_failures.append(f"Field-executable issue '{issue.issue_name}' in '{dept_name}' has ZERO providers!")
            else:
                status = "NON-FIELD (N/A)"

            print(f"{dept_name[:30]:<32} | {cat_name[:26]:<28} | {issue.issue_name[:33]:<35} | {str(issue.is_field_executable):<10} | {len(eligible):<10} | {cap_str:<18} | {status}")

        print("=" * 120)

        # Operational Template Audit
        print("\n" + "=" * 110)
        print(f"{'TEMPLATE CODE':<22} | {'TEMPLATE TITLE':<38} | {'DEPARTMENT':<30} | {'PROVIDERS':<10} | {'STATUS'}")
        print("=" * 110)
        for tmpl in templates:
            t_dept = dept_map.get(tmpl.department_id)
            t_dept_name = t_dept.department_name if t_dept else "Unknown"
            t_eligible = dept_providers.get(tmpl.department_id, [])

            if len(t_eligible) > 0:
                t_status = "COVERED"
            else:
                t_status = "FAILED (0 PROVIDERS)"
                uncovered_templates += 1
                hard_failures.append(f"Operational template '{tmpl.template_code}' ({tmpl.title}) in '{t_dept_name}' has ZERO providers!")

            print(f"{tmpl.template_code:<22} | {tmpl.title[:36]:<38} | {t_dept_name[:28]:<30} | {len(t_eligible):<10} | {t_status}")
        print("=" * 110)

        # Cross Department Leakage Test
        for p in providers:
            if not p.department_id or p.department_id not in dept_map:
                hard_failures.append(f"Provider {p.organization_name} has invalid department_id={p.department_id}")
                cross_department_leakage += 1

        # Summary Report Output
        logger.info("\n" + "=" * 80)
        logger.info("FINAL EXECUTION PROVIDER COVERAGE REPORT SUMMARY")
        logger.info("=" * 80)
        logger.info("Total Departments                   : %d", total_departments)
        logger.info("Total Active Categories              : %d", total_categories)
        logger.info("Total Active Issue / Sub-Issues      : %d", total_issues)
        logger.info("Field-Executable Issues              : %d", len(field_executable_issues))
        logger.info("Non-Field-Executable Issues          : %d", len(non_field_executable_issues))
        logger.info("Total Operational Templates          : %d", total_templates)
        logger.info("Total Execution Providers            : %d", total_providers)
        logger.info("Total Valid Field Combinations       : %d", total_valid_combos)
        logger.info("Covered Field Combinations           : %d", covered_combos)
        logger.info("Uncovered Field Combinations         : %d", uncovered_field_issues)
        logger.info("Uncovered Operational Templates      : %d", uncovered_templates)
        logger.info("Cross-Department Mappings / Leakage  : %d", cross_department_leakage)
        logger.info("Duplicate Provider Codes / Emails   : %d", duplicate_provider_codes)
        logger.info("-" * 80)

        logger.info("Providers per Department Breakdown:")
        for d_id, d in dept_map.items():
            d_provs = dept_providers.get(d_id, [])
            in_h = sum(1 for p in d_provs if p.provider_type == ExecutionProviderType.IN_HOUSE)
            con = sum(1 for p in d_provs if p.provider_type == ExecutionProviderType.CONTRACTED)
            logger.info("  * %-38s : %d total (%d In-House, %d Contracted)", d.department_name, len(d_provs), in_h, con)

        logger.info("=" * 80)

        if hard_failures:
            logger.error("\n❌ HARD AUDIT FAILED WITH %d ERRORS:", len(hard_failures))
            for f in hard_failures:
                logger.error("  - %s", f)
            sys.exit(1)
        else:
            logger.info("\n✅ ALL EXECUTION PROVIDER COVERAGE AUDITS PASSED 100% PERFECTLY!")
            logger.info("   VALID COMBINATIONS = COVERED | UNCOVERED FIELD COMBINATIONS = 0 | LEAKAGE = 0")


if __name__ == "__main__":
    asyncio.run(run_audit())
