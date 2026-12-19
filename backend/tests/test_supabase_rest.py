import httpx
import pytest

from app.core.auth import AuthenticatedUser
from app.core.config import Settings
from app.core.errors import UpstreamError
from app.services.supabase_rest import SupabaseRestClient
from tests.conftest import USER_A


@pytest.mark.asyncio
async def test_supabase_error_body_is_not_exposed_to_api_clients(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    class FailedRequestClient:
        def __init__(self, *, timeout: float) -> None:
            assert timeout > 0

        async def __aenter__(self) -> "FailedRequestClient":
            return self

        async def __aexit__(self, *_args: object) -> None:
            return None

        async def request(self, *_args: object, **_kwargs: object) -> httpx.Response:
            return httpx.Response(
                400,
                json={"message": "private table and policy information"},
            )

    monkeypatch.setattr(
        "app.services.supabase_rest.httpx.AsyncClient",
        FailedRequestClient,
    )
    settings = Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_anon_key="anon-test-key",
    )
    user = AuthenticatedUser(
        id=USER_A,
        email="user@example.com",
        access_token="test-token",
    )

    with pytest.raises(UpstreamError) as error:
        await SupabaseRestClient(settings).select("tasks", user)

    assert "private table" not in str(error.value)
    assert "status 400" in str(error.value)
