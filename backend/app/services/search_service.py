from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.models.complaint import Complaint
from app.db.models.department import Department
from app.db.models.work_order import WorkOrder


class SearchService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def global_search(self, q: str, limit: int = 5):
        clean_q = q.strip() if q else ""
        if not clean_q:
            return {
                "query": q,
                "totalResults": 0,
                "complaints": [],
                "workOrders": [],
                "departments": [],
            }

        pattern = f"%{clean_q}%"

        # 1. Complaints Search
        complaint_conditions = [
            Complaint.docket_number.ilike(pattern),
            Complaint.title.ilike(pattern),
            Complaint.description.ilike(pattern),
        ]
        if "cmp" in clean_q.lower() or "complaint" in clean_q.lower() or "ticket" in clean_q.lower():
            complaint_conditions.append(Complaint.complaint_id > 0)
        digits = "".join([ch for ch in clean_q if ch.isdigit()])
        if digits and len(digits) <= 5:
            complaint_conditions.append(Complaint.complaint_id == int(digits))

        complaint_stmt = (
            select(Complaint)
            .where(or_(*complaint_conditions))
            .order_by(Complaint.complaint_id.desc())
            .limit(limit)
        )

        complaints_res = (await self.db.execute(complaint_stmt)).scalars().all()
        complaints_data = [
            {
                "id": c.complaint_id,
                "docketNumber": c.docket_number,
                "title": c.title or f"Complaint #{c.docket_number}",
                "status": c.status.value if hasattr(c.status, "value") else str(c.status),
                "priority": "MEDIUM",
                "ward": "Bengaluru Ward",
                "type": "COMPLAINT",
                "url": f"/complaints/{c.complaint_id}",
            }
            for c in complaints_res
        ]


        # 2. Work Orders Search
        wo_conditions = [WorkOrder.instructions.ilike(pattern)]
        if "wo" in clean_q.lower() or "work" in clean_q.lower() or "order" in clean_q.lower():
            wo_conditions.append(WorkOrder.work_order_id > 0)
        digits = "".join([ch for ch in clean_q if ch.isdigit()])
        if digits:
            wo_id = int(digits)
            if wo_id > 2026000:
                wo_id = wo_id - 2026000
            wo_conditions.append(WorkOrder.work_order_id == wo_id)

        wo_stmt = (
            select(WorkOrder)
            .where(or_(*wo_conditions))
            .order_by(WorkOrder.work_order_id.desc())
            .limit(limit)
        )

        wo_res = (await self.db.execute(wo_stmt)).scalars().all()
        work_orders_data = [
            {
                "id": w.work_order_id,
                "workOrderNumber": f"WO-{2026000 + w.work_order_id}",
                "title": f"Field Repair & Maintenance Order #{w.work_order_id}",
                "status": w.work_status.value if hasattr(w.work_status, "value") else str(w.work_status),
                "contractorName": "Civic Maintenance Crew #4",
                "type": "WORK_ORDER",
                "url": f"/work-orders/{w.work_order_id}",
            }
            for w in wo_res
        ]


        # 3. Departments Search
        dept_stmt = (
            select(Department)
            .where(
                or_(
                    Department.department_name.ilike(pattern),
                    Department.description.ilike(pattern),
                )
            )
            .order_by(Department.department_name.asc())
            .limit(limit)
        )
        dept_res = (await self.db.execute(dept_stmt)).scalars().all()
        departments_data = [
            {
                "id": d.department_id,
                "departmentName": d.department_name,
                "departmentCode": d.department_name.split()[0] if d.department_name else f"DEPT-{d.department_id}",
                "isActive": True,
                "type": "DEPARTMENT",
                "url": f"/complaints?department={d.department_id}",
            }
            for d in dept_res
        ]


        total_results = len(complaints_data) + len(work_orders_data) + len(departments_data)

        return {
            "query": clean_q,
            "totalResults": total_results,
            "complaints": complaints_data,
            "workOrders": work_orders_data,
            "departments": departments_data,
        }
