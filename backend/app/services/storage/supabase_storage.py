import uuid
from pathlib import Path

import httpx

from app.core.config import settings
from app.core.exceptions import UpstreamServiceError
from app.services.storage.base import StorageBackend


class SupabaseStorageBackend(StorageBackend):
    """Real Supabase Storage-backed implementation, behind the same
    interface as LocalStorageBackend. Requires `SUPABASE_URL` and
    `SUPABASE_SERVICE_KEY` to be configured — neither was available to this
    build (only the DB connection string was), so this raises a clear error
    if selected without them rather than silently no-op'ing. See
    misc/gaps/assumption_tobe_takecared.md.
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

    async def save(self, *, filename: str, content: bytes, content_type: str) -> str:
        suffix = Path(filename).suffix
        object_path = f"{uuid.uuid4().hex}{suffix}"
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{self._base_url}/storage/v1/object/{self._bucket}/{object_path}",
                headers={**self._headers, "Content-Type": content_type},
                content=content,
            )
        if response.status_code >= 400:
            raise UpstreamServiceError(f"Supabase Storage upload failed: {response.text}")
        return f"{self._base_url}/storage/v1/object/public/{self._bucket}/{object_path}"

    async def delete(self, url: str) -> None:
        object_path = url.split(f"/{self._bucket}/", 1)[-1]
        async with httpx.AsyncClient(timeout=30.0) as client:
            await client.delete(
                f"{self._base_url}/storage/v1/object/{self._bucket}/{object_path}", headers=self._headers
            )
