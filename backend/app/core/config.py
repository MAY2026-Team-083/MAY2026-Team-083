from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# Resolved relative to this file (backend/app/core/config.py -> backend/.env)
# rather than the process's CWD, so `.env` is found the same way whether the
# app is launched from `backend/` (per backend/README.md) or tests run from
# the repo root.
_BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
_ENV_FILES = [_BACKEND_DIR / ".env", _BACKEND_DIR.parent / ".env"]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=_ENV_FILES, extra="ignore")

    database_url: str = "postgresql+asyncpg://civicsaathi:civicsaathi@localhost:5432/civicsaathi"
    environment: str = "development"
    auto_seed_development_data: bool = False
    demo_seed_enabled: bool = True
    demo_seed_version: int = 4




    # Selects the active login flow. Only "password" is implemented today;
    # "sso" is reserved for a future single sign-on integration.
    login_mode: str = "password"
    secret_supabase_pwd: str = ""

    # Auth (see core/security.py)
    jwt_secret: str = "dev-only-secret-change-me"
    jwt_algorithm: str = "HS256"
    access_token_ttl_minutes: int = 30
    refresh_token_ttl_days: int = 14

    # Media storage backend (see services/storage/)
    storage_backend: str = "supabase"  # "supabase"
    supabase_url: str = ""
    supabase_service_key: str = ""
    supabase_storage_bucket: str = "evidence"

    # CORS — the Vite dev server origin by default
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000", "http://127.0.0.1:3000"]


    # In-process cache TTLs (see core/cache.py)
    reference_data_cache_ttl_seconds: int = 300
    dashboard_cache_ttl_seconds: int = 60

    # Gemini API (see services/gemini_service.py) — read from GEMINI_API_KEY
    # in backend/.env, same as every other setting here.
    #
    # Pinned versions like gemini-2.5-flash/-flash-lite are deprecated for
    # new API keys/projects (confirmed via a live 404: "no longer available
    # to new users") even though they still appear in models.list. The
    # "-latest" aliases are Google-maintained pointers that always resolve
    # to a currently-available model, so they're the safer default here.
    gemini_api_key: str = ""
    gemini_classification_model: str = "gemini-flash-lite-latest"
    gemini_verification_model: str = "gemini-flash-latest"
    gemini_analysis_models: list[str] = [
        "gemini-3.6-flash",
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite",
        "gemini-3.5-flash",
        "gemini-flash-latest",
    ]

    # Reverse Geocoding provider (see services/geocoding.py)
    geocoding_provider: str = "nominatim"  # "nominatim" | "google" | "null"
    geocoding_api_key: str = ""
    geocoding_api_url: str = "https://nominatim.openstreetmap.org/reverse"
    geocoding_timeout_seconds: float = 5.0

    # Notification delivery gateways (see services/notification_gateway.py)
    email_provider: str = "null"  # "smtp" | "mock" | "null"
    email_host: str = ""
    email_port: int = 587
    email_username: str = ""
    email_password: str = ""
    email_from: str = "noreply@civicsaathi.gov.in"
    email_use_tls: bool = True
    email_timeout_seconds: float = 5.0

    sms_provider: str = "null"  # "twilio" | "mock" | "null"
    sms_account_sid: str = ""
    sms_auth_token: str = ""
    sms_from: str = ""
    sms_timeout_seconds: float = 5.0


settings = Settings()
