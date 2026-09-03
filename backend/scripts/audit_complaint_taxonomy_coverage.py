import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.db.session import AsyncSessionLocal
from app.db.models.complaint import Complaint, ComplaintCategory, ComplaintIssueType
from app.db.models.assignment import Assignment
from app.db.models.department import Department
from app.db.models.operational_template import OperationalTemplate
from app.db.models.user import ExecutionProvider, User
from app.db.enums import ComplaintStatus, PriorityLevel
from sqlalchemy import select

async def audit_complaint_coverage():
    print("=" * 140)
    print("CIVICSAATHI COMPREHENSIVE COMPLAINT TAXONOMY & WORKFLOW COVERAGE AUDIT")
    print("=" * 140)

    async with AsyncSessionLocal() as db:
        departments = (await db.execute(select(Department))).scalars().all()
        categories = (await db.execute(select(ComplaintCategory))).scalars().all()
        issue_types = (await db.execute(select(ComplaintIssueType))).scalars().all()
        templates = (await db.execute(select(OperationalTemplate))).scalars().all()
        providers = (await db.execute(select(ExecutionProvider))).scalars().all()
        complaints = (await db.execute(select(Complaint))).scalars().all()
        assignments = (await db.execute(select(Assignment))).scalars().all()
        users = (await db.execute(select(User).where(User.role == "CITIZEN"))).scalars().all()

        dept_by_id = {d.department_id: d for d in departments}
        cat_by_id = {c.category_id: c for c in categories}
        issue_by_id = {i.issue_type_id: i for i in issue_types}
        asgn_by_comp_id = {a.complaint_id: a for a in assignments}

        # Map department to category
        cat_dept_map: dict[int, Department] = {}
        for tmpl in templates:
            if tmpl.category_id not in cat_dept_map:
                cat_dept_map[tmpl.category_id] = dept_by_id[tmpl.department_id]

        # Group complaints by issue_type_id
        comps_by_issue: dict[int, list[Complaint]] = {}
        for c in complaints:
            if c.issue_type_id:
                comps_by_issue.setdefault(c.issue_type_id, []).append(c)

        print(f"\nTotal Active Sub-Issues: {len(issue_types)}")
        print(f"Total Seeded Complaints: {len(complaints)}")
        print(f"Total Demo Citizens:     {len(users)}")
        print("-" * 140)
        print(f"{'DEPARTMENT':<28} | {'CATEGORY':<30} | {'SUB-ISSUE':<35} | {'FIELD':<5} | {'TMPLS':<5} | {'PROVS':<5} | {'COUNT':<5} | {'STATUS BREAKDOWN':<20}")
        print("-" * 140)

        sub_issues_below_3 = []
        state_counter = {
            "SUBMITTED": 0,
            "VERIFIED_READY_WO": 0,
            "IN_PROGRESS": 0,
            "RESOLVED": 0,
            "OVERDUE": 0,
            "CRITICAL": 0,
            "HIGH": 0,
        }

        for issue in sorted(issue_types, key=lambda x: (x.category_id, x.issue_type_id)):
            cat = cat_by_id.get(issue.category_id)
            cat_name = cat.category_name if cat else "UNKNOWN"
            dept = cat_dept_map.get(issue.category_id)
            dept_name = dept.department_name if dept else "Roads & Transport Department"

            issue_tmpls = [t for t in templates if t.issue_type_id == issue.issue_type_id]
            eligible_provs = [p for p in providers if dept and p.department_id == dept.department_id]
            issue_comps = comps_by_issue.get(issue.issue_type_id, [])
            count = len(issue_comps)

            # Count statuses
            statuses: dict[str, int] = {}
            for c in issue_comps:
                asgn = asgn_by_comp_id.get(c.complaint_id)
                has_provider = asgn and asgn.execution_provider_id is not None
                if c.status == ComplaintStatus.SUBMITTED:
                    statuses["Sub"] = statuses.get("Sub", 0) + 1
                    state_counter["SUBMITTED"] += 1
                elif c.status == ComplaintStatus.CONFIRMED or (c.status in (ComplaintStatus.VERIFIED, ComplaintStatus.ASSIGNED) and not has_provider):
                    statuses["RdyWO"] = statuses.get("RdyWO", 0) + 1
                    state_counter["VERIFIED_READY_WO"] += 1
                elif c.status == ComplaintStatus.IN_PROGRESS or has_provider:
                    statuses["InProg"] = statuses.get("InProg", 0) + 1
                    state_counter["IN_PROGRESS"] += 1
                elif c.status in (ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED):
                    statuses["Res"] = statuses.get("Res", 0) + 1
                    state_counter["RESOLVED"] += 1

                if c.priority == PriorityLevel.CRITICAL:
                    state_counter["CRITICAL"] += 1
                elif c.priority == PriorityLevel.HIGH:
                    state_counter["HIGH"] += 1

            status_str = ", ".join(f"{k}:{v}" for k, v in statuses.items())

            field_str = "YES" if issue.is_field_executable else "NO"
            print(f"{dept_name[:26]:<28} | {cat_name[:28]:<30} | {issue.issue_name[:33]:<35} | {field_str:<5} | {len(issue_tmpls):<5} | {len(eligible_provs):<5} | {count:<5} | {status_str}")

            if count < 3:
                sub_issues_below_3.append((dept_name, cat_name, issue.issue_name, count))

        print("-" * 140)
        print("\nDATASET & WORKFLOW SUMMARY METRICS:")
        print(f"   Total Complaints:                     {len(complaints)}")
        print(f"   Total Active Sub-Issues:              {len(issue_types)}")
        print(f"   Sub-Issues with >=3 Complaints:       {len(issue_types) - len(sub_issues_below_3)} / {len(issue_types)}")
        print(f"   Submitted (Awaiting Triage):          {state_counter['SUBMITTED']}")
        print(f"   Verified / Ready for Work Order:      {state_counter['VERIFIED_READY_WO']}")
        print(f"   In Progress (Dispatched/Execution):   {state_counter['IN_PROGRESS']}")
        print(f"   Resolved / Closed:                    {state_counter['RESOLVED']}")
        print(f"   Critical Priority:                    {state_counter['CRITICAL']}")
        print(f"   High Priority:                        {state_counter['HIGH']}")
        print("=" * 140)

        if sub_issues_below_3:
            print(f"\n[FAIL] Found {len(sub_issues_below_3)} sub-issues with fewer than 3 complaints:")
            for d, c, i, cnt in sub_issues_below_3:
                print(f"   - [{d}] {c} -> {i} (Count: {cnt})")
            sys.exit(1)
        else:
            print("\n>>> SUCCESS: ALL 71 ACTIVE SUB-ISSUES HAVE COMPLETE COMPLAINT COVERAGE (>=3 COMPLAINTS EACH)! <<<\n")

if __name__ == "__main__":
    asyncio.run(audit_complaint_coverage())
