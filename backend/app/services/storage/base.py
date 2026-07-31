from abc import ABC, abstractmethod


class StorageBackend(ABC):
    """Stable interface both storage implementations share, so
    MediaService never depends on which one is configured
    (`settings.storage_backend`)."""

    @abstractmethod
    async def save(self, *, filename: str, content: bytes, content_type: str) -> str:
        """Persists `content` and returns a URL clients can fetch it from."""

    @abstractmethod
    async def delete(self, url: str) -> None:
        """Best-effort delete; safe to call on a URL that no longer exists."""
