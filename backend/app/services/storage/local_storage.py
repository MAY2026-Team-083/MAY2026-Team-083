import uuid
from pathlib import Path
from typing import AsyncGenerator

from app.core.config import settings
from app.core.exceptions import NotFoundError
from app.services.storage.base import StorageBackend


class LocalStorageBackend(StorageBackend):
    """Dev/test default: writes to disk under `settings.local_storage_dir`.
    No network dependency, so tests never touch Supabase Storage."""

    def __init__(self, root_dir: str | Path | None = None) -> None:
        if root_dir is not None:
            self._root = Path(root_dir)
        else:
            dir_str = getattr(settings, "local_storage_dir", None)
            if dir_str:
                self._root = Path(dir_str)
            else:
                self._root = Path(__file__).resolve().parent.parent.parent.parent / "var" / "media"
        self._root.mkdir(parents=True, exist_ok=True)

    async def save(self, *, filename: str, content: bytes, content_type: str) -> str:
        suffix = Path(filename).suffix
        stored_name = f"{uuid.uuid4().hex}{suffix}"
        (self._root / stored_name).write_bytes(content)
        return stored_name

    async def load(self, key: str) -> bytes:
        path = self._root / key
        if not path.exists():
            raise NotFoundError("Stored file not found.")
        return path.read_bytes()

    async def stream(self, key: str, chunk_size: int = 64 * 1024) -> AsyncGenerator[bytes, None]:
        path = self._root / key
        if not path.exists():
            raise NotFoundError("Stored file not found.")
        with open(path, "rb") as f:
            while chunk := f.read(chunk_size):
                yield chunk

    async def delete(self, key: str) -> None:
        path = self._root / key
        if path.exists():
            path.unlink()
