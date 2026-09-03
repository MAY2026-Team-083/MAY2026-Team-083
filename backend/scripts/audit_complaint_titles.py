import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.db.session import AsyncSessionLocal
from app.db.models.complaint import Complaint, ComplaintCategory, ComplaintIssueType
from sqlalchemy import select

async def main():
    async with AsyncSessionLocal() as db:
        stmt = (
            select(Complaint, ComplaintCategory, ComplaintIssueType)
            .outerjoin(ComplaintCategory, Complaint.category_id == ComplaintCategory.category_id)
            .outerjoin(ComplaintIssueType, Complaint.issue_type_id == ComplaintIssueType.issue_type_id)
            .order_by(Complaint.complaint_id)
        )
        complaints = (await db.execute(stmt)).all()
        print(f"Total Complaints in DB: {len(complaints)}")
        mismatches = []
        for comp, cat, issue in complaints:
            cat_name = cat.category_name if cat else "NONE"
            issue_name = issue.issue_name if issue else "NONE"
            title_lower = (comp.title or "").lower()
            
            # Check for glaring semantic contradictions
            if "pothole" in title_lower and "road" not in cat_name.lower():
                mismatches.append((comp.complaint_id, comp.docket_number, comp.title, cat_name, issue_name))
            elif "water" in title_lower and "water" not in cat_name.lower() and "toilet" not in cat_name.lower():
                mismatches.append((comp.complaint_id, comp.docket_number, comp.title, cat_name, issue_name))
            elif "garbage" in title_lower and "solid waste" not in cat_name.lower() and "sanitation" not in cat_name.lower():
                mismatches.append((comp.complaint_id, comp.docket_number, comp.title, cat_name, issue_name))
            elif "streetlight" in title_lower and "electric" not in cat_name.lower():
                mismatches.append((comp.complaint_id, comp.docket_number, comp.title, cat_name, issue_name))

        print(f"\nFound {len(mismatches)} semantic title-taxonomy contradictions in DB:")
        for cid, doc, title, cat, issue in mismatches:
            print(f"  ID #{cid:<4} | Docket: {doc:<20} | Title: \"{title}\"")
            print(f"         Category: {cat} | Issue: {issue}")

if __name__ == "__main__":
    asyncio.run(main())
