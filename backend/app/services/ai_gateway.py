from typing import Any, Protocol

import httpx
from fastapi import Depends

from app.core.config import Settings, get_settings
from app.core.errors import ServiceUnavailableError, UpstreamError


class AIGatewayClient(Protocol):
    """Kontrak komunikasi ke OpenRouter AI Gateway (OpenAI-compatible)."""

    async def complete(
        self,
        messages: list[dict[str, str]],
        *,
        model: str | None = None,
        temperature: float = 0.2,
    ) -> str: ...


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
    """Klien OpenAI-compatible untuk OpenRouter AI Gateway saja (tanpa logika agent)."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    async def complete(
        self,
        messages: list[dict[str, str]],
        *,
        model: str | None = None,
        temperature: float = 0.2,
    ) -> str:
        if not self._settings.is_ai_gateway_configured:
            raise ServiceUnavailableError(
                "OpenRouter AI Gateway belum dikonfigurasi. Isi OPENROUTER_BASE_URL, OPENROUTER_API_KEY, dan OPENROUTER_DEFAULT_MODEL.",
            )

        selected_model = (model or self._settings.openrouter_default_model).strip()
        url = f"{self._settings.openrouter_base_url.rstrip('/')}/chat/completions"
        headers: dict[str, str] = {
            "Authorization": f"Bearer {self._settings.openrouter_api_key}",
            "Content-Type": "application/json",
        }
        if self._settings.openrouter_site_url.strip():
            headers["HTTP-Referer"] = self._settings.openrouter_site_url.strip()
        if self._settings.openrouter_app_name.strip():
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
            raise UpstreamError("Tidak dapat menghubungi OpenRouter AI Gateway.") from exc

        if response.status_code >= 400:
            raise UpstreamError(
                f"OpenRouter AI Gateway mengembalikan status {response.status_code}.",
            )

        data = response.json()
        choices = data.get("choices")
        if not isinstance(choices, list) or not choices:
            raise UpstreamError("Respons OpenRouter tidak berisi pilihan jawaban.")

        message = choices[0].get("message") if isinstance(choices[0], dict) else None
        raw_content = message.get("content") if isinstance(message, dict) else None
        content = _extract_message_text(raw_content)
        if not content:
            raise UpstreamError("Respons model dari OpenRouter kosong.")
        return content


def get_ai_gateway(settings: Settings = Depends(get_settings)) -> AIGatewayClient:
    """Provider dependency AIGatewayClient untuk FastAPI routers."""
    return OpenRouterClient(settings)
