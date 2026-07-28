from app.core.config import settings
from app.services.storage.base import StorageBackend
from app.services.storage.local_storage import LocalStorageBackend

__all__ = ["StorageBackend", "get_storage_backend"]


def get_storage_backend() -> StorageBackend:
    if settings.storage_backend == "supabase":
        from app.services.storage.supabase_storage import SupabaseStorageBackend

        return SupabaseStorageBackend()
    return LocalStorageBackend()
