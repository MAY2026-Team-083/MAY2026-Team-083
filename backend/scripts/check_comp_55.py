import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.db.session import AsyncSessionLocal
from app.db.models.complaint import Complaint, ComplaintCategory, ComplaintIssueType
from app.db.models.assignment import Assignment
from app.db.models.department import Department
from sqlalchemy import select

async def main():
    async with AsyncSessionLocal() as db:
        stmt = (
            select(Complaint, ComplaintCategory, ComplaintIssueType, Assignment, Department)
            .outerjoin(ComplaintCategory, Complaint.category_id == ComplaintCategory.category_id)
            .outerjoin(ComplaintIssueType, Complaint.issue_type_id == ComplaintIssueType.issue_type_id)
            .outerjoin(Assignment, Complaint.complaint_id == Assignment.complaint_id)
            .outerjoin(Department, Assignment.department_id == Department.department_id)
            .where(Complaint.docket_number.ilike('%55%') | (Complaint.complaint_id == 55))
        )
        results = (await db.execute(stmt)).all()
        print(f"Found {len(results)} matching complaints:")
        for comp, cat, issue, asgn, dept in results:
            print(f"ID: {comp.complaint_id} | Docket: {comp.docket_number}")
            print(f"  Title: \"{comp.title}\"")
            print(f"  Description: \"{comp.description}\"")
            print(f"  Category ID: {comp.category_id} -> {cat.category_name if cat else None}")
            print(f"  Issue Type ID: {comp.issue_type_id} -> {issue.issue_name if issue else None}")
            print(f"  Assignment Dept: {dept.department_name if dept else None}")

if __name__ == "__main__":
    asyncio.run(main())
