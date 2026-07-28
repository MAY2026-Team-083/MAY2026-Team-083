from sqlalchemy.ext.asyncio import AsyncSession


class BaseRepository:
    """Holds the session; subclasses only ever run queries, never business
    rules (those live in services/*.py per backend/README.md's layering)."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db
