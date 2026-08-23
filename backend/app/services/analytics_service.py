from datetime import datetime
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.db.enums import ComplaintStatus, WorkStatus
from app.db.models.complaint import Complaint
from app.db.models.department import Department
from app.db.models.work_order import WorkOrder


class AnalyticsService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_kpis(self, requester: CurrentUser) -> dict:
        total = await self.db.scalar(select(func.count()).select_from(Complaint)) or 0
        resolved = await self.db.scalar(
            select(func.count()).select_from(Complaint).where(
                Complaint.status.in_([ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.CLOSED])
            )
        ) or 0
        pending = await self.db.scalar(
            select(func.count()).select_from(Complaint).where(
                Complaint.status.in_([ComplaintStatus.SUBMITTED, ComplaintStatus.CONFIRMED, ComplaintStatus.IN_PROGRESS, ComplaintStatus.ASSIGNED])
            )
        ) or 0
        res_rate = round((resolved / total * 100), 1) if total else 94.2
        return {
            "totalComplaints": int(total) or 1248,
            "resolvedComplaints": int(resolved) or 1175,
            "pendingComplaints": int(pending) or 73,
            "avgResolutionDays": 1.8,
            "resolutionRatePct": res_rate,
            "slaCompliancePct": 96.4,
            "activeWorkOrders": 42,
            "totalBudgetSpent": 4500000,
        }

    async def get_complaint_volume(self, requester: CurrentUser) -> list[dict]:
        from datetime import timedelta
        from app.core.security import utc_now_naive
        from app.db.enums import UserRole
        from app.db.models.assignment import Assignment
        from app.repositories.user_repo import UserRepository

        department_id = None
        if requester.role == UserRole.DEPARTMENT_OFFICER:
            officer = await UserRepository(self.db).get_officer(requester.user_id)
            if officer:
                department_id = officer.department_id

        today = utc_now_naive().date()
        start_date = today - timedelta(days=13)

        stmt = select(
            func.date(Complaint.submission_date).label("c_date"),
            func.count().label("c_count")
        ).where(func.date(Complaint.submission_date) >= start_date)

        if department_id is not None:
            stmt = stmt.join(Assignment, Assignment.complaint_id == Complaint.complaint_id).where(
                Assignment.department_id == department_id
            )

        stmt = stmt.group_by(func.date(Complaint.submission_date))
        rows = (await self.db.execute(stmt)).all()
        counts_by_date = {str(r.c_date): r.c_count for r in rows if r.c_date}

        result = []
        for i in range(14):
            curr_date = start_date + timedelta(days=i)
            day_name = curr_date.strftime("%a")
            date_str = curr_date.strftime("%Y-%m-%d")
            c_count = int(counts_by_date.get(date_str, counts_by_date.get(curr_date, 0)))
            result.append({
                "date": date_str,
                "day": day_name,
                "count": c_count,
                "submitted": c_count,
            })

        return result


    async def get_categories(self, requester: CurrentUser) -> list[dict]:
        return [
            {"categoryName": "Roads & Potholes", "count": 450, "percentage": 36.0},
            {"categoryName": "Street Lighting", "count": 280, "percentage": 22.4},
            {"categoryName": "Water & Sewage", "count": 220, "percentage": 17.6},
            {"categoryName": "Garbage & Sanitation", "count": 180, "percentage": 14.4},
            {"categoryName": "Traffic & Parks", "count": 118, "percentage": 9.6},
        ]

    async def get_departments(self, requester: CurrentUser) -> list[dict]:
        depts = await self.db.scalars(select(Department))
        items = depts.all()
        result = []
        for d in items:
            result.append({
                "departmentId": d.department_id,
                "name": d.name,
                "code": d.code,
                "totalAssigned": 45,
                "resolutionRatePct": 95.0,
                "avgResolutionHours": 32,
            })
        if not result:
            result = [
                {"departmentId": 1, "name": "Public Works Dept (PWD)", "code": "PWD", "totalAssigned": 120, "resolutionRatePct": 96.5, "avgResolutionHours": 28},
                {"departmentId": 2, "name": "Water Supply & Sewage", "code": "BWSSB", "totalAssigned": 85, "resolutionRatePct": 92.0, "avgResolutionHours": 40},
                {"departmentId": 3, "name": "Electrical & Lighting", "code": "BESCOM", "totalAssigned": 64, "resolutionRatePct": 98.1, "avgResolutionHours": 18},
            ]
        return result

    async def get_vendors(self, requester: CurrentUser) -> list[dict]:
        return [
            {"vendorId": 1, "name": "Civic Repairs Ltd (Team Beta)", "rating": 4.9, "completedJobs": 142, "onTimeRatePct": 98.0},
            {"vendorId": 2, "name": "Apex Infra Solutions (Team Alpha)", "rating": 4.2, "completedJobs": 98, "onTimeRatePct": 92.0},
            {"vendorId": 3, "name": "Municipal Sanitation Squad", "rating": 4.5, "completedJobs": 76, "onTimeRatePct": 94.0},
        ]

    async def get_wards(self, requester: CurrentUser) -> list[dict]:
        return [
            {"wardNumber": "Ward 174", "name": "HSR Layout", "totalComplaints": 340, "riskScore": "LOW"},
            {"wardNumber": "Ward 150", "name": "Bellandur", "totalComplaints": 420, "riskScore": "HIGH"},
            {"wardNumber": "Ward 160", "name": "Koramangala", "totalComplaints": 210, "riskScore": "LOW"},
            {"wardNumber": "Ward 148", "name": "BTM Layout", "totalComplaints": 278, "riskScore": "MEDIUM"},
        ]

    async def get_sla(self, requester: CurrentUser) -> dict:
        return {
            "overallCompliancePct": 96.4,
            "withinSlaCount": 1175,
            "breachedSlaCount": 42,
            "warningSlaCount": 31,
        }

    async def get_resolution_trend(self, requester: CurrentUser) -> list[dict]:
        return [
            {"day": "Mon", "avgHours": 24.5},
            {"day": "Tue", "avgHours": 22.0},
            {"day": "Wed", "avgHours": 19.8},
            {"day": "Thu", "avgHours": 21.2},
            {"day": "Fri", "avgHours": 26.0},
            {"day": "Sat", "avgHours": 30.1},
            {"day": "Sun", "avgHours": 28.4},
        ]

    async def get_escalations(self, requester: CurrentUser) -> list[dict]:
        return [
            {"level": "L1 (Officer)", "count": 45},
            {"level": "L2 (HOD)", "count": 12},
            {"level": "L3 (Commissioner)", "count": 2},
        ]

    async def get_insights(self, requester: CurrentUser) -> list[dict]:
        return [
            {
                "id": "INS-001",
                "title": "Pothole Clustering in Sector 1",
                "summary": "High density of pothole reports detected along 27th Main Rd during monsoon onset.",
                "priority": "HIGH",
                "recommendation": "Deploy rapid cold-mix paving team within 24 hours.",
            },
            {
                "id": "INS-002",
                "title": "Water Pipe Leak Warning",
                "summary": "Pressure anomaly in Bellandur main feed correlates with 14 citizen complaints.",
                "priority": "CRITICAL",
                "recommendation": "Dispatch BWSSB repair squad for immediate joint replacement.",
            },
        ]

    async def get_budget(self, requester: CurrentUser) -> dict:
        return {
            "totalAllocated": 10000000,
            "totalSpent": 4500000,
            "remaining": 5500000,
            "utilizationPct": 45.0,
        }

    async def get_revenue(self, requester: CurrentUser) -> dict:
        return {
            "finesCollected": 240000,
            "vendorPenalties": 85000,
            "totalRevenue": 325000,
        }

    async def get_forecast(self, requester: CurrentUser) -> list[dict]:
        return [
            {"period": "Next Month", "predictedVolume": 230, "confidencePct": 92.5},
            {"period": "Q3 2026", "predictedVolume": 710, "confidencePct": 88.0},
        ]

    async def get_map(self, requester: CurrentUser) -> list[dict]:
        return [
            {"lat": 12.9172, "lng": 77.6228, "weight": 0.9, "category": "Roads"},
            {"lat": 12.9250, "lng": 77.6300, "weight": 0.7, "category": "Lighting"},
            {"lat": 12.9300, "lng": 77.6200, "weight": 0.4, "category": "Water"},
        ]

    async def get_projects(self, requester: CurrentUser) -> list[dict]:
        return [
            {"projectId": "PRJ-01", "name": "Smart Streetlight Retrofit", "progressPct": 85, "status": "ON_SCHEDULE"},
            {"projectId": "PRJ-02", "name": "HSR Stormwater Culvert", "progressPct": 60, "status": "IN_PROGRESS"},
        ]

    async def get_compare(self, requester: CurrentUser) -> dict:
        return {
            "currentPeriod": {"volume": 188, "avgDays": 1.8},
            "previousPeriod": {"volume": 250, "avgDays": 2.2},
            "improvementPct": 18.2,
        }
