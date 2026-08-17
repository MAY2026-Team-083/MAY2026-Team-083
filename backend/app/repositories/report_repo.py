from __future__ import annotations

from datetime import datetime

from sqlalchemy import func, select

from app.core.pagination import PageParams
from app.db.enums import ReportType
from app.db.models.report import Report, ReportJob, ReportSchedule
from app.repositories.base import BaseRepository


class ReportRepository(BaseRepository):
    async def get_by_id(self, report_id: int) -> Report | None:
        return await self.db.scalar(select(Report).where(Report.report_id == report_id))

    async def list(
        self,
        params: PageParams,
        *,
        report_type: ReportType | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
    ) -> tuple[list[Report], int]:
        stmt = select(Report)
        if report_type is not None:
            stmt = stmt.where(Report.report_type == report_type)
        if date_from is not None:
            stmt = stmt.where(Report.created_at >= date_from)
        if date_to is not None:
            stmt = stmt.where(Report.created_at <= date_to)

        total = await self.db.scalar(select(func.count()).select_from(stmt.subquery()))
        stmt = stmt.order_by(Report.created_at.desc()).offset(params.offset).limit(params.limit)
        result = await self.db.scalars(stmt)
        return list(result.all()), int(total or 0)

    def add(self, report: Report) -> None:
        self.db.add(report)

    async def commit(self) -> None:
        await self.db.commit()

    async def get_schedule(self, schedule_id: int) -> ReportSchedule | None:
        return await self.db.scalar(select(ReportSchedule).where(ReportSchedule.schedule_id == schedule_id))

    async def list_schedules(self) -> list[ReportSchedule]:
        result = await self.db.scalars(select(ReportSchedule))
        return list(result.all())

    def add_schedule(self, schedule: ReportSchedule) -> None:
        self.db.add(schedule)

    async def delete_schedule(self, schedule: ReportSchedule) -> None:
        await self.db.delete(schedule)

    async def get_job_by_id(self, job_id: str) -> ReportJob | None:
        return await self.db.scalar(select(ReportJob).where(ReportJob.job_id == job_id))

    def add_job(self, job: ReportJob) -> None:
        self.db.add(job)
