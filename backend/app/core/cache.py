"""Small in-process TTL cache.

Applied only to reads that are either reference data (departments, categories —
low write frequency) or expensive read-time aggregations (dashboard/SLA
overdue-chronic checks) — see misc/gaps/assumption_tobe_takecared.md for the
reasoning and why Redis is deliberately not introduced yet.

Single-process only: correct for this app's current single-instance
deployment. If the app is ever run with multiple workers/instances, this
would need to move to a shared cache (e.g. Redis) to stay consistent.

Usage is a plain dict-like get/set on one of the two shared caches below
(safe under asyncio's single-threaded cooperative scheduling — a lost race
between two concurrent misses just means the same query runs twice, not a
correctness issue), plus `invalidate_prefix` called from the corresponding
write-path service methods.
"""

from cachetools import TTLCache

from app.core.config import settings

reference_data_cache: TTLCache = TTLCache(maxsize=512, ttl=settings.reference_data_cache_ttl_seconds)
dashboard_cache: TTLCache = TTLCache(maxsize=512, ttl=settings.dashboard_cache_ttl_seconds)


def invalidate_prefix(cache: TTLCache, key_prefix: str) -> None:
    stale = [k for k in cache if k.startswith(f"{key_prefix}:")]
    for k in stale:
        del cache[k]
