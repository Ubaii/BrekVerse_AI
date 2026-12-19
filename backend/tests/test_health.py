from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def test_health_unconfigured() -> None:
    settings = Settings(
        _env_file=None,
        supabase_url="",
        supabase_anon_key="",
        openrouter_base_url="https://openrouter.ai/api/v1",
        openrouter_api_key="",
        openrouter_default_model="nvidia/nemotron-3-ultra-550b-a55b:free",
    )
    client = TestClient(create_app(settings))
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body == {
        "status": "ok",
        "app_env": "development",
        "supabase_configured": False,
        "ai_gateway_configured": False,
        "ai_model": "nvidia/nemotron-3-ultra-550b-a55b:free",
        "langgraph_ready": True,
        "integrations_connected": 0,
    }


def test_health_configured() -> None:
    settings = Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_anon_key="anon-key",
        openrouter_base_url="https://openrouter.ai/api/v1",
        openrouter_api_key="or-test-key",
        openrouter_default_model="nvidia/nemotron-3-ultra-550b-a55b:free",
    )
    client = TestClient(create_app(settings))
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["supabase_configured"] is True
    assert body["ai_gateway_configured"] is True
    assert body["ai_model"] == "nvidia/nemotron-3-ultra-550b-a55b:free"
    assert body["langgraph_ready"] is True
    assert body["integrations_connected"] == 0
