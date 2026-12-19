from unittest.mock import AsyncMock, patch

import httpx
from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import create_app
from app.services.supabase_rest import get_db_client
from tests.conftest import USER_A, InMemorySupabaseClient


def _configured_settings() -> Settings:
    return Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_anon_key="anon-test-key",
    )


def test_auth_missing_header_returns_401() -> None:
    settings = _configured_settings()
    app = create_app(settings)
    app.dependency_overrides[get_settings] = lambda: settings
    client = TestClient(app)

    response = client.get("/api/v1/tasks")
    assert response.status_code == 401


def test_auth_invalid_header_format_returns_401() -> None:
    settings = _configured_settings()
    app = create_app(settings)
    app.dependency_overrides[get_settings] = lambda: settings
    client = TestClient(app)

    response = client.get("/api/v1/tasks", headers={"Authorization": "Basic abc"})
    assert response.status_code == 401


def test_auth_unconfigured_supabase_returns_503() -> None:
    settings = Settings(_env_file=None, supabase_url="", supabase_anon_key="")
    app = create_app(settings)
    app.dependency_overrides[get_settings] = lambda: settings
    client = TestClient(app)

    response = client.get(
        "/api/v1/tasks",
        headers={"Authorization": "Bearer some-jwt"},
    )
    assert response.status_code == 503


def test_auth_rejected_token_returns_401() -> None:
    settings = _configured_settings()
    app = create_app(settings)
    app.dependency_overrides[get_settings] = lambda: settings
    client = TestClient(app)

    fake_response = httpx.Response(status_code=401, json={"msg": "Invalid JWT"})
    mock_get = AsyncMock(return_value=fake_response)

    with patch("app.core.auth.httpx.AsyncClient.get", mock_get):
        response = client.get(
            "/api/v1/tasks",
            headers={"Authorization": "Bearer expired-token"},
        )
    assert response.status_code == 401


def test_auth_valid_token_succeeds() -> None:
    settings = _configured_settings()
    db = InMemorySupabaseClient()
    app = create_app(settings)
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_db_client] = lambda: db
    client = TestClient(app)

    fake_response = httpx.Response(
        status_code=200,
        json={
            "id": str(USER_A),
            "email": "mahasiswa@example.com",
            "user_metadata": {"full_name": "Budi Santoso"},
        },
    )
    mock_get = AsyncMock(return_value=fake_response)

    with patch("app.core.auth.httpx.AsyncClient.get", mock_get):
        response = client.get(
            "/api/v1/tasks",
            headers={"Authorization": "Bearer valid-token"},
        )
    assert response.status_code == 200
    assert response.json() == []
