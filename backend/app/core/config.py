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

    @property
    def is_supabase_configured(self) -> bool:
        return bool(self.supabase_url.strip() and self.supabase_anon_key.strip())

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
