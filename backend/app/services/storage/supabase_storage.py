import uuid
from pathlib import Path

import httpx

from app.core.config import settings
from app.core.exceptions import NotFoundError, UpstreamServiceError
from app.services.storage.base import StorageBackend


class SupabaseStorageBackend(StorageBackend):
    """Supabase Storage-backed implementation, behind the same interface as
    LocalStorageBackend. Requires `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`.
    The bucket is assumed private: `save()`/`delete()` return/accept opaque
    object keys (never a public URL), and `load()` downloads bytes through
    the authenticated Storage API for the app to stream back to clients
    itself, after its own permission checks.
    """

    def __init__(self) -> None:
        if not settings.supabase_url or not settings.supabase_service_key:
            raise UpstreamServiceError(
                "SUPABASE_URL / SUPABASE_SERVICE_KEY are not configured; "
                "set STORAGE_BACKEND=local for now or provide Supabase Storage credentials."
            )
        self._base_url = settings.supabase_url.rstrip("/")
        self._bucket = settings.supabase_storage_bucket
        self._headers = {
            "Authorization": f"Bearer {settings.supabase_service_key}",
            "apikey": settings.supabase_service_key,
        }

    def _object_url(self, key: str) -> str:
        return f"{self._base_url}/storage/v1/object/{self._bucket}/{key}"

    async def save(self, *, filename: str, content: bytes, content_type: str) -> str:
        suffix = Path(filename).suffix
        object_key = f"{uuid.uuid4().hex}{suffix}"
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                self._object_url(object_key),
                headers={**self._headers, "Content-Type": content_type},
                content=content,
            )
        if response.status_code >= 400:
            raise UpstreamServiceError(f"Supabase Storage upload failed: {response.text}")
        return object_key

    async def load(self, key: str) -> bytes:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(self._object_url(key), headers=self._headers)
        if response.status_code >= 400:
            # Supabase Storage reports a missing object as HTTP 400 with an
            # embedded {"statusCode": "404", "code": "NoSuchKey"} body, not
            # an actual HTTP 404 — verified against a live bucket.
            try:
                is_missing = response.json().get("statusCode") == "404"
            except ValueError:
                is_missing = False
            if is_missing:
                raise NotFoundError("Stored file not found.")
            raise UpstreamServiceError(f"Supabase Storage download failed: {response.text}")
        return response.content

    async def delete(self, key: str) -> None:
        async with httpx.AsyncClient(timeout=30.0) as client:
            await client.delete(self._object_url(key), headers=self._headers)
