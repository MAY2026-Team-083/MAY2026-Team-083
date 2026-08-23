from unittest.mock import patch

import pytest

from app.core.config import Settings
from app.core.exceptions import NotFoundError, UpstreamServiceError
from app.services.storage.supabase_storage import SupabaseStorageBackend


def _settings(**overrides) -> Settings:
    fields = {
        "supabase_url": "https://project.supabase.co",
        "supabase_service_key": "service-key",
        "supabase_storage_bucket": "evidence",
        **overrides,
    }
    return Settings(_env_file=None, **fields)


class _FakeResponse:
    def __init__(self, status_code: int, content: bytes = b"", text: str = "", json_body: dict | None = None) -> None:
        self.status_code = status_code
        self.content = content
        self.text = text or content.decode(errors="ignore")
        self._json_body = json_body

    def json(self) -> dict:
        if self._json_body is None:
            raise ValueError("no JSON body")
        return self._json_body

    async def aread(self) -> bytes:
        return self.content

    async def aclose(self) -> None:
        pass

    async def aiter_bytes(self, chunk_size: int = 64 * 1024):
        for i in range(0, len(self.content), chunk_size):
            yield self.content[i : i + chunk_size]


class _FakeAsyncClient:
    def __init__(self, response: _FakeResponse) -> None:
        self._response = response
        self.calls: list[tuple[str, str, dict]] = []

    async def __aenter__(self) -> "_FakeAsyncClient":
        return self

    async def __aexit__(self, *exc_info) -> None:
        return None

    async def aclose(self) -> None:
        pass

    def build_request(self, method: str, url: str, headers: dict):
        return (method, url, headers)

    async def send(self, req, stream: bool = False):
        method, url, headers = req
        self.calls.append((method, url, headers))
        return self._response

    async def post(self, url: str, headers: dict, content: bytes) -> _FakeResponse:
        self.calls.append(("POST", url, headers))
        return self._response

    async def get(self, url: str, headers: dict) -> _FakeResponse:
        self.calls.append(("GET", url, headers))
        return self._response

    async def delete(self, url: str, headers: dict) -> _FakeResponse:
        self.calls.append(("DELETE", url, headers))
        return self._response


def test_init_raises_when_credentials_missing() -> None:
    with patch("app.services.storage.supabase_storage.settings", _settings(supabase_url="")):
        with pytest.raises(UpstreamServiceError):
            SupabaseStorageBackend()


async def test_save_returns_object_key_not_url() -> None:
    with patch("app.services.storage.supabase_storage.settings", _settings()):
        backend = SupabaseStorageBackend()
        fake_client = _FakeAsyncClient(_FakeResponse(200))
        with patch("httpx.AsyncClient", return_value=fake_client):
            key = await backend.save(filename="photo.jpg", content=b"bytes", content_type="image/jpeg")

    assert key.endswith(".jpg")
    assert "://" not in key
    method, url, headers = fake_client.calls[0]
    assert method == "POST"
    assert url.endswith(f"/storage/v1/object/evidence/{key}")
    assert headers["Authorization"] == "Bearer service-key"


async def test_save_raises_on_upload_failure() -> None:
    with patch("app.services.storage.supabase_storage.settings", _settings()):
        backend = SupabaseStorageBackend()
        fake_client = _FakeAsyncClient(_FakeResponse(500, text="boom"))
        with patch("httpx.AsyncClient", return_value=fake_client):
            with pytest.raises(UpstreamServiceError):
                await backend.save(filename="photo.jpg", content=b"bytes", content_type="image/jpeg")


async def test_load_returns_bytes() -> None:
    with patch("app.services.storage.supabase_storage.settings", _settings()):
        backend = SupabaseStorageBackend()
        fake_client = _FakeAsyncClient(_FakeResponse(200, content=b"file-bytes"))
        with patch("httpx.AsyncClient", return_value=fake_client):
            content = await backend.load("abc123.jpg")

    assert content == b"file-bytes"


async def test_load_raises_not_found_on_missing_object_string_status() -> None:
    with patch("app.services.storage.supabase_storage.settings", _settings()):
        backend = SupabaseStorageBackend()
        response = _FakeResponse(
            400, json_body={"statusCode": "404", "error": "not_found", "message": "Object not found"}
        )
        fake_client = _FakeAsyncClient(response)
        with patch("httpx.AsyncClient", return_value=fake_client):
            with pytest.raises(NotFoundError):
                await backend.load("missing.jpg")


async def test_load_raises_not_found_on_integer_status_code() -> None:
    with patch("app.services.storage.supabase_storage.settings", _settings()):
        backend = SupabaseStorageBackend()
        # Integer 404 in statusCode field
        response = _FakeResponse(
            400, json_body={"statusCode": 404, "error": "not_found", "message": "Object not found"}
        )
        fake_client = _FakeAsyncClient(response)
        with patch("httpx.AsyncClient", return_value=fake_client):
            with pytest.raises(NotFoundError):
                await backend.load("missing.jpg")


async def test_load_raises_upstream_error_on_500() -> None:
    with patch("app.services.storage.supabase_storage.settings", _settings()):
        backend = SupabaseStorageBackend()
        response = _FakeResponse(
            500, text="Internal Server Error"
        )
        fake_client = _FakeAsyncClient(response)
        with patch("httpx.AsyncClient", return_value=fake_client):
            with pytest.raises(UpstreamServiceError):
                await backend.load("missing.jpg")


async def test_stream_returns_chunks() -> None:
    with patch("app.services.storage.supabase_storage.settings", _settings()):
        backend = SupabaseStorageBackend()
        payload = b"chunk1_chunk2_chunk3"
        fake_client = _FakeAsyncClient(_FakeResponse(200, content=payload))
        with patch("httpx.AsyncClient", return_value=fake_client):
            chunks = []
            async for chunk in backend.stream("streamed.jpg", chunk_size=6):
                chunks.append(chunk)

    assert b"".join(chunks) == payload
    assert len(chunks) > 1


async def test_stream_raises_not_found_on_missing_object() -> None:
    with patch("app.services.storage.supabase_storage.settings", _settings()):
        backend = SupabaseStorageBackend()
        response = _FakeResponse(
            404, json_body={"statusCode": 404, "message": "Object not found"}
        )
        fake_client = _FakeAsyncClient(response)
        with patch("httpx.AsyncClient", return_value=fake_client):
            with pytest.raises(NotFoundError):
                async for _ in backend.stream("missing.jpg"):
                    pass


async def test_delete_calls_object_endpoint() -> None:
    with patch("app.services.storage.supabase_storage.settings", _settings()):
        backend = SupabaseStorageBackend()
        fake_client = _FakeAsyncClient(_FakeResponse(200))
        with patch("httpx.AsyncClient", return_value=fake_client):
            await backend.delete("abc123.jpg")

    method, url, _ = fake_client.calls[0]
    assert method == "DELETE"
    assert url.endswith("/storage/v1/object/evidence/abc123.jpg")
