from unittest.mock import AsyncMock, patch
from urllib.parse import parse_qs, urlparse
from uuid import UUID

import httpx
import pytest

from app.core.config import Settings
from app.core.errors import UpstreamError, ValidationFailedError
from app.services.integrations import (
    create_oauth_state,
    exchange_oauth_code,
    revoke_oauth_token,
    verify_oauth_state,
)
from tests.conftest import USER_A, USER_B, InMemorySupabaseClient, build_test_client


def _integration_settings(
    *,
    service_role: bool = True,
    google: bool = True,
    notion: bool = True,
) -> Settings:
    return Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_anon_key="anon-test-key",
        supabase_service_role_key="service-role-test" if service_role else "",
        openrouter_base_url="https://openrouter.ai/api/v1",
        openrouter_api_key="router-test-key",
        openrouter_default_model="nvidia/nemotron-3-ultra-550b-a55b:free",
        cors_origins="http://localhost:3000",
        frontend_url="http://localhost:3000",
        backend_public_url="https://api.example.test",
        google_client_id="google-client-id" if google else "",
        google_client_secret="google-client-secret" if google else "",
        notion_client_id="notion-client-id" if notion else "",
        notion_client_secret="notion-client-secret" if notion else "",
        integration_state_secret="state-secret-test",
    )


def _fake_response(status_code: int, payload: dict) -> httpx.Response:
    return httpx.Response(status_code=status_code, json=payload)


def test_status_reports_oauth_availability_and_guest_state(
    fake_db: InMemorySupabaseClient,
) -> None:
    settings = _integration_settings()
    client, _, _ = build_test_client(db=fake_db, settings=settings)
    res = client.get("/api/v1/integrations/status")
    assert res.status_code == 200
    items = {item["id"]: item for item in res.json()["items"]}
    for provider in ("google_calendar", "gmail", "notion"):
        assert items[provider]["available"] is True
        assert items[provider]["connected"] is False
        assert "Siap dihubungkan" in items[provider]["detail"]
    assert "whatsapp" not in items

    guest_client, _, _ = build_test_client(
        db=fake_db, settings=settings, optional_signed_in=False
    )
    guest_items = {
        item["id"]: item for item in guest_client.get("/api/v1/integrations/status").json()["items"]
    }
    assert guest_items["google_calendar"]["connected"] is False
    assert "Masuk" in guest_items["google_calendar"]["detail"] or "Siap dihubungkan" in guest_items["google_calendar"]["detail"]

    no_admin = _integration_settings(service_role=False)
    no_admin_client, _, _ = build_test_client(db=fake_db, settings=no_admin)
    no_admin_items = {
        item["id"]: item
        for item in no_admin_client.get("/api/v1/integrations/status").json()["items"]
    }
    assert no_admin_items["google_calendar"]["available"] is False
    assert "SUPABASE_SERVICE_ROLE_KEY" in no_admin_items["google_calendar"]["detail"]


def test_connect_builds_signed_oauth_urls_and_validates_provider(
    fake_db: InMemorySupabaseClient,
) -> None:
    settings = _integration_settings()
    client, _, _ = build_test_client(db=fake_db, settings=settings)

    google_res = client.post("/api/v1/integrations/google_calendar/connect")
    assert google_res.status_code == 200
    parsed = urlparse(google_res.json()["authorize_url"])
    assert parsed.netloc == "accounts.google.com"
    params = parse_qs(parsed.query)
    assert params["client_id"] == ["google-client-id"]
    assert params["redirect_uri"] == [
        "https://api.example.test/api/v1/integrations/google_calendar/callback"
    ]
    assert "calendar.readonly" in params["scope"][0]
    assert params["access_type"] == ["offline"]
    state_user = verify_oauth_state(settings, params["state"][0], "google_calendar")
    assert state_user == USER_A

    notion_res = client.post("/api/v1/integrations/notion/connect")
    assert notion_res.status_code == 200
    notion_parsed = urlparse(notion_res.json()["authorize_url"])
    assert notion_parsed.netloc == "api.notion.com"
    notion_params = parse_qs(notion_parsed.query)
    assert notion_params["client_id"] == ["notion-client-id"]
    assert notion_params["owner"] == ["user"]
    assert notion_params["redirect_uri"] == [
        "https://api.example.test/api/v1/integrations/notion/callback"
    ]

    assert client.post("/api/v1/integrations/unknown/connect").status_code == 404

    unconfigured = _integration_settings(google=False)
    plain_client, _, _ = build_test_client(db=fake_db, settings=unconfigured)
    assert plain_client.post("/api/v1/integrations/gmail/connect").status_code == 503


def test_oauth_callback_stores_connection_and_disconnect_removes_it(
    fake_db: InMemorySupabaseClient,
) -> None:
    settings = _integration_settings()
    client, _, _ = build_test_client(user_id=USER_A, db=fake_db, settings=settings)
    state = create_oauth_state(settings, USER_A, "google_calendar")

    exchange = AsyncMock(
        return_value={
            "access_token": "ya29.test-access",
            "refresh_token": "1//test-refresh",
            "token_expires_at": "2026-12-22T10:00:00+00:00",
            "scopes": "openid email calendar.readonly",
            "account_label": "mahasiswa@example.com",
        }
    )
    with patch("app.routers.integrations.exchange_oauth_code", exchange):
        callback = client.get(
            "/api/v1/integrations/google_calendar/callback",
            params={"code": "auth-code", "state": state},
            follow_redirects=False,
        )
    assert callback.status_code == 302
    assert callback.headers["location"] == (
        "http://localhost:3000/integrations?integration=connected&provider=google_calendar"
    )
    exchange.assert_awaited_once()
    stored = fake_db.tables["integration_connections"]
    assert len(stored) == 1
    assert stored[0]["user_id"] == str(USER_A)
    assert stored[0]["provider"] == "google_calendar"
    assert stored[0]["access_token"] == "ya29.test-access"
    assert stored[0]["refresh_token"] == "1//test-refresh"

    status_a = {
        item["id"]: item
        for item in client.get("/api/v1/integrations/status").json()["items"]
    }
    assert status_a["google_calendar"]["connected"] is True
    assert "mahasiswa@example.com" in status_a["google_calendar"]["detail"]
    assert status_a["gmail"]["connected"] is False

    other_client, _, _ = build_test_client(user_id=USER_B, db=fake_db, settings=settings)
    status_b = {
        item["id"]: item
        for item in other_client.get("/api/v1/integrations/status").json()["items"]
    }
    assert status_b["google_calendar"]["connected"] is False

    revoke = AsyncMock()
    with patch("app.routers.integrations.revoke_oauth_token", revoke):
        deleted = client.delete("/api/v1/integrations/google_calendar")
    assert deleted.status_code == 204
    revoke.assert_awaited_once_with("google_calendar", "ya29.test-access")
    assert fake_db.tables["integration_connections"] == []

    status_after = {
        item["id"]: item
        for item in client.get("/api/v1/integrations/status").json()["items"]
    }
    assert status_after["google_calendar"]["connected"] is False
    assert client.delete("/api/v1/integrations/unknown").status_code == 404


def test_oauth_callback_handles_denied_and_invalid_state(
    fake_db: InMemorySupabaseClient,
) -> None:
    settings = _integration_settings()
    client, _, _ = build_test_client(db=fake_db, settings=settings)

    invalid = client.get(
        "/api/v1/integrations/gmail/callback",
        params={"code": "auth-code", "state": "tampered.state"},
        follow_redirects=False,
    )
    assert invalid.status_code == 302
    assert invalid.headers["location"] == (
        "http://localhost:3000/integrations?integration=error&provider=gmail"
    )

    denied = client.get(
        "/api/v1/integrations/gmail/callback",
        params={"error": "access_denied"},
        follow_redirects=False,
    )
    assert denied.status_code == 302
    assert "integration=error" in denied.headers["location"]

    cross_provider_state = create_oauth_state(settings, USER_A, "google_calendar")
    crossed = client.get(
        "/api/v1/integrations/gmail/callback",
        params={"code": "auth-code", "state": cross_provider_state},
        follow_redirects=False,
    )
    assert "integration=error" in crossed.headers["location"]

    with pytest.raises(ValidationFailedError):
        verify_oauth_state(settings, "bad", "gmail")


def test_oauth_state_expires(fake_db: InMemorySupabaseClient, monkeypatch: pytest.MonkeyPatch) -> None:
    settings = _integration_settings()
    monkeypatch.setattr("app.services.integrations.STATE_TTL_SECONDS", -1)
    state = create_oauth_state(settings, USER_A, "notion")
    with pytest.raises(ValidationFailedError):
        verify_oauth_state(settings, state, "notion")


async def test_google_exchange_oauth_code_uses_official_endpoints() -> None:
    settings = _integration_settings()
    token_response = _fake_response(
        200,
        {
            "access_token": "google-access",
            "refresh_token": "google-refresh",
            "expires_in": 3600,
        },
    )
    userinfo_response = _fake_response(200, {"email": "pengguna@example.com"})
    mock_post = AsyncMock(return_value=token_response)
    mock_get = AsyncMock(return_value=userinfo_response)
    with (
        patch("app.services.integrations.httpx.AsyncClient.post", mock_post),
        patch("app.services.integrations.httpx.AsyncClient.get", mock_get),
    ):
        result = await exchange_oauth_code(
            settings,
            "gmail",
            "code-123",
            "https://api.example.test/api/v1/integrations/gmail/callback",
        )
    assert result["access_token"] == "google-access"
    assert result["refresh_token"] == "google-refresh"
    assert result["account_label"] == "pengguna@example.com"
    assert result["token_expires_at"] is not None
    post_args = mock_post.call_args
    assert post_args.args[0] == "https://oauth2.googleapis.com/token"
    assert post_args.kwargs["data"]["code"] == "code-123"
    assert post_args.kwargs["data"]["client_secret"] == "google-client-secret"
    assert mock_get.call_args.args[0] == "https://openidconnect.googleapis.com/v1/userinfo"


async def test_notion_exchange_oauth_code_uses_basic_auth() -> None:
    settings = _integration_settings()
    token_response = _fake_response(
        200,
        {"access_token": "notion-access", "workspace_name": "Ruang Belajar"},
    )
    mock_post = AsyncMock(return_value=token_response)
    with patch("app.services.integrations.httpx.AsyncClient.post", mock_post):
        result = await exchange_oauth_code(
            settings,
            "notion",
            "notion-code",
            "https://api.example.test/api/v1/integrations/notion/callback",
        )
    assert result["access_token"] == "notion-access"
    assert result["account_label"] == "Ruang Belajar"
    args = mock_post.call_args
    assert args.args[0] == "https://api.notion.com/v1/oauth/token"
    assert args.kwargs["auth"] == ("notion-client-id", "notion-client-secret")
    assert args.kwargs["json"]["code"] == "notion-code"


async def test_exchange_failure_and_revoke_are_safe() -> None:
    settings = _integration_settings()
    failed = _fake_response(400, {"error": "invalid_grant"})
    with patch(
        "app.services.integrations.httpx.AsyncClient.post",
        AsyncMock(return_value=failed),
    ):
        with pytest.raises(UpstreamError):
            await exchange_oauth_code(
                settings, "google_calendar", "bad", "https://api.example.test/cb"
            )

    revoke_post = AsyncMock(return_value=_fake_response(200, {}))
    with patch("app.services.integrations.httpx.AsyncClient.post", revoke_post):
        await revoke_oauth_token("gmail", "token-abc")
    assert revoke_post.call_args.args[0] == "https://oauth2.googleapis.com/revoke"
    assert revoke_post.call_args.kwargs["data"] == {"token": "token-abc"}

    revoke_post.reset_mock()
    with patch("app.services.integrations.httpx.AsyncClient.post", revoke_post):
        await revoke_oauth_token("notion", "token-abc")
    revoke_post.assert_not_called()
    assert isinstance(USER_A, UUID)
