from unittest.mock import AsyncMock, patch

import httpx
import pytest

from app.core.config import Settings
from app.core.errors import ServiceUnavailableError, UpstreamError
from app.services.ai_gateway import OpenRouterClient


async def test_openrouter_requires_api_key() -> None:
    settings = Settings(
        _env_file=None,
        openrouter_base_url="https://openrouter.ai/api/v1",
        openrouter_api_key="",
        openrouter_default_model="nvidia/nemotron-3-ultra-550b-a55b:free",
    )
    client = OpenRouterClient(settings)

    with pytest.raises(ServiceUnavailableError) as exc_info:
        await client.complete([{"role": "user", "content": "Halo"}])
    assert "AI Gateway" in exc_info.value.message


async def test_openrouter_sends_expected_request_and_model() -> None:
    settings = Settings(
        _env_file=None,
        openrouter_base_url="https://openrouter.ai/api/v1",
        openrouter_api_key="sk-or-v1-test-key",
        openrouter_default_model="nvidia/nemotron-3-ultra-550b-a55b:free",
        openrouter_site_url="http://localhost:3000",
        openrouter_app_name="BrekVerse AI",
    )
    client = OpenRouterClient(settings)

    fake_response = httpx.Response(
        status_code=200,
        json={
            "choices": [
                {
                    "message": {
                        "role": "assistant",
                        "content": "Fokus selesaikan tugas prioritas tinggi dulu.",
                    }
                }
            ]
        },
    )
    mock_post = AsyncMock(return_value=fake_response)

    with patch("app.services.ai_gateway.httpx.AsyncClient.post", mock_post):
        reply = await client.complete([{"role": "user", "content": "Bantu belajar"}])

    assert reply == "Fokus selesaikan tugas prioritas tinggi dulu."
    mock_post.assert_awaited_once()
    call_args = mock_post.call_args
    assert call_args.args[0] == "https://openrouter.ai/api/v1/chat/completions"
    assert call_args.kwargs["headers"]["Authorization"] == "Bearer sk-or-v1-test-key"
    assert call_args.kwargs["headers"]["HTTP-Referer"] == "http://localhost:3000"
    assert call_args.kwargs["headers"]["X-Title"] == "BrekVerse AI"
    assert (
        call_args.kwargs["json"]["model"]
        == "nvidia/nemotron-3-ultra-550b-a55b:free"
    )


async def test_ninerouter_configuration_sends_expected_request() -> None:
    settings = Settings(
        _env_file=None,
        ninerouter_base_url="http://localhost:20128/v1",
        ninerouter_api_key="ninerouter-test-key",
        ninerouter_model="gh/gpt-4.1",
    )
    client = OpenRouterClient(settings)
    fake_response = httpx.Response(
        status_code=200,
        json={"choices": [{"message": {"content": "Siap membantu."}}]},
    )
    mock_post = AsyncMock(return_value=fake_response)

    with patch("app.services.ai_gateway.httpx.AsyncClient.post", mock_post):
        reply = await client.complete([{"role": "user", "content": "Halo"}])

    assert reply == "Siap membantu."
    call_args = mock_post.call_args
    assert call_args.args[0] == (
        "http://localhost:20128/v1/chat/completions"
    )
    assert call_args.kwargs["headers"]["Authorization"] == (
        "Bearer ninerouter-test-key"
    )
    assert call_args.kwargs["json"]["model"] == "gh/gpt-4.1"


async def test_openrouter_raises_upstream_error_on_http_failure() -> None:
    settings = Settings(
        _env_file=None,
        openrouter_base_url="https://openrouter.ai/api/v1",
        openrouter_api_key="sk-or-v1-test-key",
        openrouter_default_model="nvidia/nemotron-3-ultra-550b-a55b:free",
    )
    client = OpenRouterClient(settings)

    fake_response = httpx.Response(status_code=429, json={"error": "rate_limited"})
    mock_post = AsyncMock(return_value=fake_response)

    with patch("app.services.ai_gateway.httpx.AsyncClient.post", mock_post):
        with pytest.raises(UpstreamError) as exc_info:
            await client.complete([{"role": "user", "content": "Tes"}])
    assert "429" in exc_info.value.message
