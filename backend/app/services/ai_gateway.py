from typing import Any, Literal, Protocol

import httpx
from fastapi import Depends

from app.core.config import Settings, get_settings
from app.core.errors import ServiceUnavailableError, UpstreamError


class AIGatewayClient(Protocol):
    """Kontrak komunikasi ke AI gateway OpenAI-compatible."""

    async def complete(
        self,
        messages: list[dict[str, str]],
        *,
        model: str | None = None,
        temperature: float = 0.2,
    ) -> str: ...


AIProvider = Literal["openrouter", "ninerouter"]


def _extract_message_text(content: Any) -> str:
    """Mengekstrak teks dari format string maupun array content block OpenAI/OpenRouter."""
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, dict) and isinstance(item.get("text"), str):
                parts.append(item["text"])
        return "\n".join(parts).strip()
    return ""


class OpenRouterClient:
    """Klien OpenAI-compatible tanpa logika agent."""

    def __init__(
        self,
        settings: Settings,
        provider: AIProvider | None = None,
    ) -> None:
        self._settings = settings
        self._provider = provider

    async def complete(
        self,
        messages: list[dict[str, str]],
        *,
        model: str | None = None,
        temperature: float = 0.2,
    ) -> str:
        if self._provider == "ninerouter":
            if not self._settings.is_ninerouter_configured:
                raise ServiceUnavailableError(
                    "NineRouter belum dikonfigurasi. Isi NINEROUTER_BASE_URL, NINEROUTER_API_KEY, dan NINEROUTER_MODEL.",
                )
            base_url = self._settings.ninerouter_base_url.strip()
            api_key = self._settings.ninerouter_api_key.strip()
            default_model = self._settings.ninerouter_model.strip()
        elif self._provider == "openrouter":
            if not self._settings.is_openrouter_configured:
                raise ServiceUnavailableError(
                    "OpenRouter belum dikonfigurasi. Isi variabel OPENROUTER_*.",
                )
            base_url = self._settings.openrouter_base_url.strip()
            api_key = self._settings.openrouter_api_key.strip()
            default_model = self._settings.openrouter_default_model.strip()
        else:
            if not self._settings.is_ai_gateway_configured:
                raise ServiceUnavailableError(
                    "AI Gateway belum dikonfigurasi. Isi NINEROUTER_BASE_URL, NINEROUTER_API_KEY, dan NINEROUTER_MODEL atau variabel OPENROUTER_*.",
                )
            base_url = self._settings.ai_gateway_base_url
            api_key = self._settings.ai_gateway_api_key
            default_model = self._settings.ai_gateway_model

        selected_model = (model or default_model).strip()
        url = f"{base_url.rstrip('/')}/chat/completions"
        headers: dict[str, str] = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        if self._provider != "ninerouter" and self._settings.openrouter_site_url.strip():
            headers["HTTP-Referer"] = self._settings.openrouter_site_url.strip()
        if self._provider != "ninerouter" and self._settings.openrouter_app_name.strip():
            headers["X-Title"] = self._settings.openrouter_app_name.strip()

        payload: dict[str, Any] = {
            "model": selected_model,
            "messages": messages,
            "temperature": temperature,
        }

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(url, headers=headers, json=payload)
        except httpx.HTTPError as exc:
            raise UpstreamError("Tidak dapat menghubungi AI Gateway.") from exc

        if response.status_code >= 400:
            raise UpstreamError(
                f"AI Gateway mengembalikan status {response.status_code}.",
            )

        data = response.json()
        choices = data.get("choices")
        if not isinstance(choices, list) or not choices:
            raise UpstreamError("Respons AI Gateway tidak berisi pilihan jawaban.")

        message = choices[0].get("message") if isinstance(choices[0], dict) else None
        raw_content = message.get("content") if isinstance(message, dict) else None
        content = _extract_message_text(raw_content)
        if not content:
            raise UpstreamError("Respons model dari AI Gateway kosong.")
        return content


def get_ai_gateway(settings: Settings = Depends(get_settings)) -> AIGatewayClient:
    """Provider dependency AIGatewayClient untuk FastAPI routers."""
    return OpenRouterClient(settings)


def create_ai_gateway(
    settings: Settings,
    provider: AIProvider,
) -> AIGatewayClient:
    """Membuat klien untuk provider yang dipilih pengguna."""
    return OpenRouterClient(settings, provider)
