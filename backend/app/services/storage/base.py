from abc import ABC, abstractmethod


class StorageBackend(ABC):
    """Stable interface both storage implementations share, so
    MediaService never depends on which one is configured
    (`settings.storage_backend`). Bucket/dir contents are treated as
    private: callers get back an opaque object key, never a fetchable
    URL, and must go through `load()` (behind the app's own auth) to
    read bytes back."""

    @abstractmethod
    async def save(self, *, filename: str, content: bytes, content_type: str) -> str:
        """Persists `content` and returns the object key to store on the Evidence row."""

    @abstractmethod
    async def load(self, key: str) -> bytes:
        """Reads back the bytes stored under `key`."""

    @abstractmethod
    async def delete(self, key: str) -> None:
        """Best-effort delete; safe to call on a key that no longer exists."""
