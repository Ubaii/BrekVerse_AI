import logging
from typing import Any
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, Query, Request, status
from fastapi.responses import RedirectResponse

from app.core.auth import AuthenticatedUser, get_current_user, get_optional_user
from app.core.config import Settings, get_settings
from app.core.errors import (
    DomainError,
    NotFoundError,
    ServiceUnavailableError,
    ValidationFailedError,
)
from app.schemas.notifications import (
    IntegrationConnectOut,
    IntegrationStatusItem,
    IntegrationsStatusOut,
)
from app.services.integrations import (
    OAUTH_PROVIDERS,
    build_callback_url,
    build_oauth_authorize_url,
    delete_connection,
    exchange_oauth_code,
    get_connection,
    is_provider_configured,
    list_connections,
    provider_configuration_message,
    revoke_oauth_token,
    upsert_connection,
    verify_oauth_state,
)
from app.services.supabase_rest import (
    DatabaseClient,
    get_service_db_client,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/integrations", tags=["integrations"])

_CONNECTED_SUFFIX = {
    "google_calendar": "Sinkronisasi jadwal otomatis belum aktif.",
    "gmail": "Fitur email di agent belum aktif.",
    "notion": "Ekspor catatan belum aktif.",
}


def _oauth_item(
    provider: str,
    name: str,
    settings: Settings,
    connection: dict[str, Any] | None,
) -> IntegrationStatusItem:
    configured = is_provider_configured(provider, settings)
    connected = bool(connection)
    label = str((connection or {}).get("account_label") or "").strip()
    if connection and configured:
        title = f"Terhubung ke {label}." if provider == "notion" else f"Terhubung sebagai {label}."
        detail = f"{title} {_CONNECTED_SUFFIX[provider]}"
    elif connection:
        detail = (
            f"Akun tercatat terhubung ({label or name}), tetapi kredensial server "
            "belum lengkap. Perbarui backend/.env lalu hubungkan ulang."
        )
    elif configured:
        detail = (
            "Siap dihubungkan dengan izin resmi Notion."
            if provider == "notion"
            else "Siap dihubungkan dengan izin resmi Google."
        )
    else:
        detail = provider_configuration_message(provider, settings)
    return IntegrationStatusItem(
        id=provider,
        name=name,
        available=configured,
        connected=connected,
        detail=detail,
    )


async def _status_items(
    settings: Settings,
    user: AuthenticatedUser | None,
    service_db: DatabaseClient,
) -> list[IntegrationStatusItem]:
    connections: dict[str, dict[str, Any]] = {}
    if user is not None and settings.is_supabase_admin_configured:
        try:
            connections = await list_connections(service_db, user.id)
        except DomainError:
            connections = {}

    items = [
        _oauth_item("google_calendar", "Google Calendar", settings, connections.get("google_calendar")),
        _oauth_item("gmail", "Gmail", settings, connections.get("gmail")),
        _oauth_item("notion", "Notion", settings, connections.get("notion")),
    ]
    return items


@router.get("/status", response_model=IntegrationsStatusOut)
async def integrations_status(
    user: AuthenticatedUser | None = Depends(get_optional_user),
    settings: Settings = Depends(get_settings),
    service_db: DatabaseClient = Depends(get_service_db_client),
) -> IntegrationsStatusOut:
    """Status nyata layanan eksternal dan koneksi akun pengguna."""
    items = await _status_items(settings, user, service_db)
    return IntegrationsStatusOut(items=items)


@router.post("/{provider}/connect", response_model=IntegrationConnectOut)
async def connect_integration(
    provider: str,
    request: Request,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> IntegrationConnectOut:
    """Membuat URL izin OAuth resmi untuk provider yang dikonfigurasi."""
    if provider not in OAUTH_PROVIDERS:
        raise NotFoundError("Integrasi tidak dikenal.")
    if not is_provider_configured(provider, settings):
        raise ServiceUnavailableError(provider_configuration_message(provider, settings))
    redirect_uri = build_callback_url(settings, provider, str(request.base_url))
    url = build_oauth_authorize_url(settings, provider, user.id, redirect_uri)
    return IntegrationConnectOut(authorize_url=url)


@router.get("/{provider}/callback")
async def integration_callback(
    provider: str,
    request: Request,
    code: str | None = Query(default=None),
    state: str | None = Query(default=None),
    error: str | None = Query(default=None),
    settings: Settings = Depends(get_settings),
    service_db: DatabaseClient = Depends(get_service_db_client),
) -> RedirectResponse:
    """Callback OAuth dari penyedia; menyimpan token di server lalu kembali ke frontend."""
    if provider not in OAUTH_PROVIDERS:
        raise NotFoundError("Integrasi tidak dikenal.")

    def redirect_to_frontend(result: str) -> RedirectResponse:
        query = urlencode({"integration": result, "provider": provider})
        return RedirectResponse(
            f"{settings.frontend_base_url}/integrations?{query}",
            status_code=status.HTTP_302_FOUND,
        )

    if error or not code or not state:
        return redirect_to_frontend("error")
    if not is_provider_configured(provider, settings):
        return redirect_to_frontend("error")

    try:
        user_id = verify_oauth_state(settings, state, provider)
        redirect_uri = build_callback_url(settings, provider, str(request.base_url))
        token_payload = await exchange_oauth_code(
            settings, provider, code, redirect_uri
        )
        await upsert_connection(service_db, user_id, provider, token_payload)
    except Exception as exc:  # noqa: BLE001 - browser harus kembali ke halaman integrasi
        logger.warning("Callback OAuth %s gagal: %s", provider, type(exc).__name__)
        return redirect_to_frontend("error")
    return redirect_to_frontend("connected")


@router.delete("/{provider}", status_code=status.HTTP_204_NO_CONTENT)
async def disconnect_integration(
    provider: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
    service_db: DatabaseClient = Depends(get_service_db_client),
) -> None:
    """Memutus koneksi dan menghapus token OAuth pengguna dari server."""
    if provider not in OAUTH_PROVIDERS:
        raise NotFoundError("Integrasi tidak dikenal.")
    if not settings.is_supabase_admin_configured:
        raise ServiceUnavailableError(
            "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi untuk menyimpan koneksi.",
        )
    existing = await get_connection(service_db, user.id, provider)
    await delete_connection(service_db, user.id, provider)
    if existing and existing.get("access_token"):
        await revoke_oauth_token(provider, str(existing["access_token"]))
