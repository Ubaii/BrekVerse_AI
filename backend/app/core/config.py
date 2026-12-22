from functools import lru_cache
from pathlib import Path
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Konfigurasi backend dari environment variables dan backend/.env."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    app_host: str = "0.0.0.0"
    app_port: int = 8000
    cors_origins: str = "http://localhost:3000"

    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_storage_bucket: str = "documents"

    ninerouter_base_url: str = ""
    ninerouter_api_key: str = ""
    ninerouter_model: str = ""

    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    openrouter_api_key: str = ""
    openrouter_default_model: str = "nvidia/nemotron-3-ultra-550b-a55b:free"
    openrouter_site_url: str = "http://localhost:3000"
    openrouter_app_name: str = "BrekVerse AI"

    max_upload_mb: int = Field(default=10, ge=1, le=50)

    # Penjadwal pengingat opsional (butuh SUPABASE_SERVICE_ROLE_KEY).
    notification_scheduler_enabled: bool = True
    notification_poll_seconds: int = Field(default=60, ge=15, le=3600)
    notification_dispatch_secret: str = ""
    notification_timezone: str = "Asia/Jakarta"

    # Integrasi OAuth (Google Calendar, Gmail, Notion). Kosong = belum dikonfigurasi.
    frontend_url: str = ""
    backend_public_url: str = ""
    google_client_id: str = ""
    google_client_secret: str = ""
    notion_client_id: str = ""
    notion_client_secret: str = ""
    integration_state_secret: str = ""

    @property
    def is_supabase_configured(self) -> bool:
        return bool(self.supabase_url.strip() and self.supabase_anon_key.strip())

    @property
    def is_supabase_admin_configured(self) -> bool:
        return bool(self.supabase_url.strip() and self.supabase_service_role_key.strip())

    @property
    def is_google_oauth_configured(self) -> bool:
        return bool(
            self.google_client_id.strip() and self.google_client_secret.strip()
        )

    @property
    def is_notion_oauth_configured(self) -> bool:
        return bool(
            self.notion_client_id.strip() and self.notion_client_secret.strip()
        )

    @property
    def oauth_state_secret(self) -> str:
        return self.integration_state_secret.strip() or self.supabase_service_role_key.strip()

    @property
    def frontend_base_url(self) -> str:
        if self.frontend_url.strip():
            return self.frontend_url.strip().rstrip("/")
        if self.cors_origins_list:
            return self.cors_origins_list[0].rstrip("/")
        return "http://localhost:3000"

    @property
    def is_ninerouter_configured(self) -> bool:
        return bool(
            self.ninerouter_base_url.strip()
            and self.ninerouter_api_key.strip()
            and self.ninerouter_model.strip()
        )

    @property
    def is_openrouter_configured(self) -> bool:
        return bool(
            self.openrouter_base_url.strip()
            and self.openrouter_api_key.strip()
            and self.openrouter_default_model.strip()
        )

    @property
    def ai_gateway_base_url(self) -> str:
        if self.is_ninerouter_configured:
            return self.ninerouter_base_url.strip()
        return self.openrouter_base_url.strip()

    @property
    def ai_gateway_api_key(self) -> str:
        if self.is_ninerouter_configured:
            return self.ninerouter_api_key.strip()
        return self.openrouter_api_key.strip()

    @property
    def ai_gateway_model(self) -> str:
        if self.is_ninerouter_configured:
            return self.ninerouter_model.strip()
        return self.openrouter_default_model.strip()

    @property
    def is_ai_gateway_configured(self) -> bool:
        return bool(
            self.ai_gateway_base_url
            and self.ai_gateway_api_key
            and self.ai_gateway_model
        )

    @property
    def cors_origins_list(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    """Mengembalikan instance Settings yang di-cache."""
    return Settings()
