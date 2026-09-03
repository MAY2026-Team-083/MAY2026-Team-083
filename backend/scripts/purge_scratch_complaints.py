import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.db.session import AsyncSessionLocal
from sqlalchemy import text

async def main():
    async with AsyncSessionLocal() as db:
        try:
            pattern = "CS-2026-0000%"
            await db.execute(text("DELETE FROM work_orders WHERE assignment_id IN (SELECT assignment_id FROM assignments WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE :p OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%'))"), {"p": pattern})
            await db.execute(text("DELETE FROM assignments WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE :p OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"), {"p": pattern})
            await db.execute(text("DELETE FROM notifications WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE :p OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"), {"p": pattern})
            await db.execute(text("DELETE FROM complaint_sla_history WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE :p OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"), {"p": pattern})
            await db.execute(text("DELETE FROM complaint_flags WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE :p OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"), {"p": pattern})
            await db.execute(text("DELETE FROM complaint_governance_feedback WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE :p OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"), {"p": pattern})
            await db.execute(text("DELETE FROM complaint_status_history WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE :p OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"), {"p": pattern})
            await db.execute(text("DELETE FROM complaint_reinforcements WHERE parent_complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE :p OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"), {"p": pattern})
            await db.execute(text("DELETE FROM evidence WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE :p OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"), {"p": pattern})
            await db.execute(text("DELETE FROM complaint_locations WHERE complaint_id IN (SELECT complaint_id FROM complaints WHERE docket_number LIKE :p OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%')"), {"p": pattern})
            await db.execute(text("DELETE FROM complaints WHERE docket_number LIKE :p OR docket_number LIKE 'CS-2026-UNVER-%' OR docket_number LIKE 'CS-2026-WOFLOW-%'"), {"p": pattern})
            await db.commit()
            print("Purged scratch test complaints successfully!")
        except Exception as e:
            await db.rollback()
            print("Error during deletion:", e)

if __name__ == "__main__":
    asyncio.run(main())
