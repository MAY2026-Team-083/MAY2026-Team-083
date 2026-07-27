from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

# Supabase Transaction Pooler connection string (Port 6543).
# The prefix must be postgresql+asyncpg://
# Using the IPv4 Connection Pooler in the ap-southeast-1 region.
DATABASE_URL = "postgresql+asyncpg://postgres.tfgpnsmtjrdbjhpwujbv:zr52ccjBsnsN7Z5M@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres"

# Create the async engine
engine = create_async_engine(
    DATABASE_URL,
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
