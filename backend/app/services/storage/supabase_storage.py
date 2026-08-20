import uuid
from pathlib import Path
from typing import AsyncGenerator

import httpx

from app.core.config import settings
from app.core.exceptions import NotFoundError, UpstreamServiceError
from app.services.storage.base import StorageBackend


class SupabaseStorageBackend(StorageBackend):
    """Supabase Storage-backed implementation, behind the same interface as
    LocalStorageBackend. Requires `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`.
    The bucket is assumed private: `save()`/`delete()` return/accept opaque
    object keys (never a public URL), and `load()`/`stream()` download bytes through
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

    def _is_missing_response(self, response: httpx.Response) -> bool:
        if response.status_code == 404:
            return True
        try:
            body = response.json()
            status_code = str(body.get("statusCode", ""))
            error_type = str(body.get("error", ""))
            message = str(body.get("message", ""))
            return (
                status_code == "404"
                or error_type == "not_found"
                or message == "Object not found"
            )
        except (ValueError, AttributeError):
            return False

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
            if self._is_missing_response(response):
                raise NotFoundError("Stored file not found.")
            raise UpstreamServiceError(f"Supabase Storage download failed: {response.text}")
        return response.content

    async def stream(self, key: str, chunk_size: int = 64 * 1024) -> AsyncGenerator[bytes, None]:
        client = httpx.AsyncClient(timeout=30.0)
        try:
            req = client.build_request("GET", self._object_url(key), headers=self._headers)
            response = await client.send(req, stream=True)
            if response.status_code >= 400:
                await response.aread()
                if self._is_missing_response(response):
                    await response.aclose()
                    await client.aclose()
                    raise NotFoundError("Stored file not found.")
                err_text = response.text
                await response.aclose()
                await client.aclose()
                raise UpstreamServiceError(f"Supabase Storage download failed: {err_text}")

            try:
                async for chunk in response.aiter_bytes(chunk_size=chunk_size):
                    yield chunk
            finally:
                await response.aclose()
        finally:
            await client.aclose()

    async def delete(self, key: str) -> None:
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.delete(self._object_url(key), headers=self._headers)
            if res.status_code in (401, 403):
                raise UpstreamServiceError(f"Supabase Storage delete permission error: {res.text}")
