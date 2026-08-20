from app.core.config import settings
from app.core.exceptions import UpstreamServiceError
from app.services.storage.base import StorageBackend

__all__ = ["StorageBackend", "get_storage_backend"]


def get_storage_backend() -> StorageBackend:
    backend_type = (settings.storage_backend or "").strip().lower()
    if backend_type == "supabase":
        from app.services.storage.supabase_storage import SupabaseStorageBackend

        return SupabaseStorageBackend()
    if backend_type == "local":
        from app.services.storage.local_storage import LocalStorageBackend

        return LocalStorageBackend()
    raise UpstreamServiceError(
        f"Unsupported or unconfigured STORAGE_BACKEND='{settings.storage_backend}'. "
        "CivicSaathi requires STORAGE_BACKEND=supabase."
    )
