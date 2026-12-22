from typing import Any, Literal, Protocol

import httpx
from fastapi import Depends

from app.core.config import Settings, get_settings
from app.core.errors import DomainError, ServiceUnavailableError, UpstreamError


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


def _decode_json_object(raw: str) -> Any:
    """Ambil objek JSON pertama dari respons gateway, termasuk respons stream dengan data tambahan."""
    import json

    stripped = raw.strip()
    if not stripped:
        return None
    try:
        return json.loads(stripped)
    except json.JSONDecodeError:
        decoder = json.JSONDecoder()
        value, _ = decoder.raw_decode(stripped)
        return value


class OpenRouterClient:
    """Klien OpenAI-compatible tanpa logika agent."""

    def __init__(
        self,
        settings: Settings,
        provider: AIProvider | None = None,
    ) -> None:
        self._settings = settings
        self._provider = provider

    def _provider_config(
        self,
        provider: AIProvider,
    ) -> tuple[str, str, str] | None:
        if provider == "ninerouter":
            if not self._settings.is_ninerouter_configured:
                return None
            return (
                self._settings.ninerouter_base_url.strip(),
                self._settings.ninerouter_api_key.strip(),
                self._settings.ninerouter_model.strip(),
            )
        if not self._settings.is_openrouter_configured:
            return None
        return (
            self._settings.openrouter_base_url.strip(),
            self._settings.openrouter_api_key.strip(),
            self._settings.openrouter_default_model.strip(),
        )

    def _candidate_providers(self) -> list[AIProvider]:
        """Provider utama lebih dulu, lalu gateway lain sebagai cadangan."""
        if self._provider == "ninerouter":
            ordered: list[AIProvider] = ["ninerouter", "openrouter"]
        elif self._provider == "openrouter":
            ordered = ["openrouter", "ninerouter"]
        else:
            # Mode auto: NineRouter (biasanya lokal/cepat) lebih dulu, lalu OpenRouter.
            ordered = ["ninerouter", "openrouter"]
        return [p for p in ordered if self._provider_config(p) is not None]

    @staticmethod
    async def _call_provider(
        *,
        provider: AIProvider,
        base_url: str,
        api_key: str,
        selected_model: str,
        messages: list[dict[str, str]],
        temperature: float,
        settings: Settings,
    ) -> str:
        url = f"{base_url.rstrip('/')}/chat/completions"
        headers: dict[str, str] = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        if provider == "openrouter" and settings.openrouter_site_url.strip():
            headers["HTTP-Referer"] = settings.openrouter_site_url.strip()
        if provider == "openrouter" and settings.openrouter_app_name.strip():
            headers["X-Title"] = settings.openrouter_app_name.strip()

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
            if response.status_code in (401, 403):
                raise UpstreamError(
                    "API key AI Gateway tidak valid atau tidak diizinkan.",
                )
            raise UpstreamError(
                f"AI Gateway mengembalikan status {response.status_code}.",
            )

        try:
            data = _decode_json_object(response.text)
        except ValueError as exc:
            raise UpstreamError("Respons AI Gateway bukan JSON yang valid.") from exc
        if not isinstance(data, dict):
            raise UpstreamError("Respons AI Gateway tidak valid.")
        choices = data.get("choices")
        if not isinstance(choices, list) or not choices:
            raise UpstreamError("Respons AI Gateway tidak berisi pilihan jawaban.")

        message = choices[0].get("message") if isinstance(choices[0], dict) else None
        raw_content = message.get("content") if isinstance(message, dict) else None
        content = _extract_message_text(raw_content)
        if not content:
            raise UpstreamError("Respons model dari AI Gateway kosong.")
        return content

    async def complete(
        self,
        messages: list[dict[str, str]],
        *,
        model: str | None = None,
        temperature: float = 0.2,
    ) -> str:
        if self._provider == "ninerouter" and not self._settings.is_ninerouter_configured:
            raise ServiceUnavailableError(
                "NineRouter belum dikonfigurasi. Isi NINEROUTER_BASE_URL, NINEROUTER_API_KEY, dan NINEROUTER_MODEL.",
            )
        if self._provider == "openrouter" and not self._settings.is_openrouter_configured:
            raise ServiceUnavailableError(
                "OpenRouter belum dikonfigurasi. Isi variabel OPENROUTER_*.",
            )
        candidates = self._candidate_providers()
        if not candidates:
            raise ServiceUnavailableError(
                "AI Gateway belum dikonfigurasi. Isi NINEROUTER_BASE_URL, NINEROUTER_API_KEY, dan NINEROUTER_MODEL atau variabel OPENROUTER_*.",
            )

        last_error: DomainError | None = None
        for index, provider in enumerate(candidates):
            config = self._provider_config(provider)
            if config is None:
                continue
            base_url, api_key, default_model = config
            # Model khusus hanya berlaku untuk provider pilihan utama; cadangan
            # memakai model default-nya sendiri yang memang tersedia di sana.
            selected_model = (model if index == 0 and model else default_model).strip()
            try:
                return await self._call_provider(
                    provider=provider,
                    base_url=base_url,
                    api_key=api_key,
                    selected_model=selected_model,
                    messages=messages,
                    temperature=temperature,
                    settings=self._settings,
                )
            except DomainError as exc:
                last_error = exc
                continue

        assert last_error is not None
        if len(candidates) > 1 and isinstance(last_error, UpstreamError):
            raise UpstreamError(
                f"{last_error.message} Semua gateway AI yang dikonfigurasi gagal menjawab.",
            ) from last_error
        raise last_error


def get_ai_gateway(settings: Settings = Depends(get_settings)) -> AIGatewayClient:
    """Provider dependency AIGatewayClient untuk FastAPI routers."""
    return OpenRouterClient(settings)


def create_ai_gateway(
    settings: Settings,
    provider: AIProvider | None,
) -> AIGatewayClient:
    """Membuat klien untuk provider yang dipilih pengguna."""
    return OpenRouterClient(settings, provider)
