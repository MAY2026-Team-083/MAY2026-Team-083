from app.core.config import settings
from app.core.exceptions import UpstreamServiceError
from app.services.storage.base import StorageBackend

__all__ = ["StorageBackend", "get_storage_backend"]


def get_storage_backend() -> StorageBackend:
    backend_type = (settings.storage_backend or "").strip().lower()
    if backend_type == "supabase":
        from app.services.storage.supabase_storage import SupabaseStorageBackend

        return SupabaseStorageBackend()

    raise UpstreamServiceError(
        "Only Supabase Storage is supported. Configure STORAGE_BACKEND=supabase."
    )
