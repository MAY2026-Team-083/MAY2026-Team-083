from app.core.config import Settings


def test_settings_default_database_url_is_present() -> None:
    settings = Settings(_env_file=None)
    assert settings.database_url.startswith("postgresql+asyncpg://")
