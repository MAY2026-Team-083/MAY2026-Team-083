import uuid
from pathlib import Path

from app.core.config import settings
from app.services.storage.base import StorageBackend


class LocalStorageBackend(StorageBackend):
    """Dev/test default: writes to disk under `settings.local_storage_dir`.
    No network dependency, so tests never touch Supabase Storage."""

    def __init__(self) -> None:
        self._root = Path(settings.local_storage_dir)
        self._root.mkdir(parents=True, exist_ok=True)

    async def save(self, *, filename: str, content: bytes, content_type: str) -> str:
        suffix = Path(filename).suffix
        stored_name = f"{uuid.uuid4().hex}{suffix}"
        (self._root / stored_name).write_bytes(content)
        return f"/media/{stored_name}"

    async def delete(self, url: str) -> None:
        stored_name = url.rsplit("/", 1)[-1]
        path = self._root / stored_name
        if path.exists():
            path.unlink()
