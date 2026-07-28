from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.core.config import settings

# Create the async engine.
# DATABASE_URL is the Supabase Transaction Pooler connection string (Port 6543,
# prefix postgresql+asyncpg://, IPv4 Connection Pooler in ap-southeast-1),
# read from settings (backend/.env) instead of being hardcoded.
engine = create_async_engine(
    settings.database_url,
    poolclass=NullPool,  # Let Supabase handle the connection pooling
    connect_args={
        "statement_cache_size": 0,           # CRITICAL: Disables statement caching
        "prepared_statement_cache_size": 0,  # Fixes asyncpg conflict with transaction mode
    },
)

# Create a configured "Session" class
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


# Dependency to inject the database session into FastAPI routes
async def get_db():
    async with AsyncSessionLocal() as session:
        yield session
