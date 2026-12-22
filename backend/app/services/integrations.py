import base64
import hashlib
import hmac
import json
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlencode
from uuid import UUID

import httpx

from app.core.auth import AuthenticatedUser
from app.core.config import Settings
from app.core.errors import ServiceUnavailableError, UpstreamError, ValidationFailedError
from app.services.supabase_rest import DatabaseClient

OAUTH_PROVIDERS = ("google_calendar", "gmail", "notion")

GOOGLE_AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo"
GOOGLE_REVOKE_URL = "https://oauth2.googleapis.com/revoke"

NOTION_AUTHORIZE_URL = "https://api.notion.com/v1/oauth/authorize"
NOTION_TOKEN_URL = "https://api.notion.com/v1/oauth/token"
NOTION_VERSION = "2022-06-28"

GOOGLE_SCOPES = {
    "google_calendar": (
        "openid email https://www.googleapis.com/auth/calendar.readonly"
    ),
    "gmail": "openid email https://www.googleapis.com/auth/gmail.readonly",
}

STATE_TTL_SECONDS = 15 * 60


def is_provider_configured(provider: str, settings: Settings) -> bool:
    """Menentukan apakah kredensial server untuk integrasi sudah lengkap."""
    if provider in ("google_calendar", "gmail"):
        return settings.is_google_oauth_configured and settings.is_supabase_admin_configured
    if provider == "notion":
        return settings.is_notion_oauth_configured and settings.is_supabase_admin_configured
    return False


def provider_configuration_message(provider: str, settings: Settings) -> str:
    if provider in ("google_calendar", "gmail"):
        if not settings.is_google_oauth_configured:
            return (
                "Belum dikonfigurasi di server. Isi GOOGLE_CLIENT_ID dan "
                "GOOGLE_CLIENT_SECRET di backend/.env."
            )
        if not settings.is_supabase_admin_configured:
            return (
                "Belum dikonfigurasi di server. Isi SUPABASE_SERVICE_ROLE_KEY "
                "agar token OAuth dapat disimpan aman."
            )
        return "Siap dihubungkan."
    if provider == "notion":
        if not settings.is_notion_oauth_configured:
            return (
                "Belum dikonfigurasi di server. Isi NOTION_CLIENT_ID dan "
                "NOTION_CLIENT_SECRET di backend/.env."
            )
        if not settings.is_supabase_admin_configured:
            return (
                "Belum dikonfigurasi di server. Isi SUPABASE_SERVICE_ROLE_KEY "
                "agar token OAuth dapat disimpan aman."
            )
        return "Siap dihubungkan."
    return "Belum tersedia."


def build_callback_url(
    settings: Settings,
    provider: str,
    request_base_url: str,
) -> str:
    """URL callback OAuth yang harus didaftarkan di penyedia layanan."""
    base = settings.backend_public_url.strip().rstrip("/") or request_base_url.rstrip("/")
    return f"{base}/api/v1/integrations/{provider}/callback"


def _b64encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _b64decode(value: str) -> bytes:
    padding = "=" * (-len(value) % 4)
    return base64.urlsafe_b64decode(f"{value}{padding}")


def _state_secret(settings: Settings) -> str:
    secret = settings.oauth_state_secret
    if not secret:
        raise ServiceUnavailableError(
            "Secret OAuth belum dikonfigurasi. Isi SUPABASE_SERVICE_ROLE_KEY "
            "atau INTEGRATION_STATE_SECRET di backend/.env.",
        )
    return secret


def create_oauth_state(settings: Settings, user_id: UUID, provider: str) -> str:
    """State OAuth bertanda tangan HMAC agar callback tidak bisa dipalsukan."""
    secret = _state_secret(settings)
    payload = {
        "u": str(user_id),
        "p": provider,
        "n": secrets.token_urlsafe(12),
        "exp": int(datetime.now(timezone.utc).timestamp()) + STATE_TTL_SECONDS,
    }
    raw = _b64encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signature = hmac.new(secret.encode("utf-8"), raw.encode("ascii"), hashlib.sha256).digest()
    return f"{raw}.{_b64encode(signature)}"


def verify_oauth_state(settings: Settings, state: str, provider: str) -> UUID:
    """Memverifikasi state OAuth dan mengembalikan user id pemiliknya."""
    try:
        secret = _state_secret(settings)
        raw, signature = state.split(".", 1)
        expected = hmac.new(
            secret.encode("utf-8"), raw.encode("ascii"), hashlib.sha256
        ).digest()
        if not hmac.compare_digest(_b64decode(signature), expected):
            raise ValueError("bad signature")
        payload = json.loads(_b64decode(raw).decode("utf-8"))
        if payload.get("p") != provider:
            raise ValueError("provider mismatch")
        if int(payload.get("exp", 0)) < int(datetime.now(timezone.utc).timestamp()):
            raise ValueError("expired state")
        return UUID(str(payload["u"]))
    except (ValidationFailedError, ServiceUnavailableError):
        raise
    except Exception as exc:  # noqa: BLE001 - semua kegagalan state diperlakukan sama
        raise ValidationFailedError(
            "Tautan OAuth tidak valid atau sudah kedaluwarsa. Coba hubungkan ulang.",
        ) from exc


def build_oauth_authorize_url(
    settings: Settings,
    provider: str,
    user_id: UUID,
    redirect_uri: str,
) -> str:
    """Menyusun URL izin resmi penyedia OAuth."""
    if not is_provider_configured(provider, settings):
        raise ServiceUnavailableError(provider_configuration_message(provider, settings))
    if provider not in OAUTH_PROVIDERS:
        raise ValidationFailedError("Integrasi ini tidak memakai OAuth.")
    state = create_oauth_state(settings, user_id, provider)
    if provider in ("google_calendar", "gmail"):
        params = {
            "client_id": settings.google_client_id.strip(),
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": GOOGLE_SCOPES[provider],
            "access_type": "offline",
            "include_granted_scopes": "true",
            "prompt": "consent",
            "state": state,
        }
        return f"{GOOGLE_AUTHORIZE_URL}?{urlencode(params)}"
    params = {
        "owner": "user",
        "client_id": settings.notion_client_id.strip(),
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "state": state,
    }
    return f"{NOTION_AUTHORIZE_URL}?{urlencode(params)}"


def _expires_at(expires_in: Any) -> str | None:
    try:
        seconds = int(expires_in)
    except (TypeError, ValueError):
        return None
    if seconds <= 0:
        return None
    return (datetime.now(timezone.utc) + timedelta(seconds=seconds)).isoformat()


async def exchange_oauth_code(
    settings: Settings,
    provider: str,
    code: str,
    redirect_uri: str,
) -> dict[str, Any]:
    """Menukar authorization code menjadi token dan menyimpan label akun."""
    if provider in ("google_calendar", "gmail"):
        payload = {
            "client_id": settings.google_client_id.strip(),
            "client_secret": settings.google_client_secret.strip(),
            "code": code,
            "grant_type": "authorization_code",
            "redirect_uri": redirect_uri,
        }
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(GOOGLE_TOKEN_URL, data=payload)
            if response.status_code >= 400:
                raise UpstreamError(
                    "Google menolak pertukaran kode OAuth. Coba hubungkan ulang.",
                )
            token = response.json()
            access_token = str(token.get("access_token") or "").strip()
            if not access_token:
                raise UpstreamError("Google tidak mengembalikan access token.")
            label = "Akun Google"
            try:
                info = await client.get(
                    GOOGLE_USERINFO_URL,
                    headers={"Authorization": f"Bearer {access_token}"},
                )
                if info.status_code < 400:
                    email = str(info.json().get("email") or "").strip()
                    if email:
                        label = email
            except (httpx.HTTPError, ValueError):
                label = "Akun Google"
        return {
            "access_token": access_token,
            "refresh_token": token.get("refresh_token"),
            "token_expires_at": _expires_at(token.get("expires_in")),
            "scopes": GOOGLE_SCOPES[provider],
            "account_label": label,
        }

    if provider == "notion":
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                NOTION_TOKEN_URL,
                auth=(
                    settings.notion_client_id.strip(),
                    settings.notion_client_secret.strip(),
                ),
                headers={"Notion-Version": NOTION_VERSION},
                json={
                    "grant_type": "authorization_code",
                    "code": code,
                    "redirect_uri": redirect_uri,
                },
            )
            if response.status_code >= 400:
                raise UpstreamError(
                    "Notion menolak pertukaran kode OAuth. Coba hubungkan ulang.",
                )
            token = response.json()
            access_token = str(token.get("access_token") or "").strip()
            if not access_token:
                raise UpstreamError("Notion tidak mengembalikan access token.")
        label = str(token.get("workspace_name") or "Workspace Notion").strip()
        return {
            "access_token": access_token,
            "refresh_token": token.get("refresh_token"),
            "token_expires_at": None,
            "scopes": "notion",
            "account_label": label,
        }

    raise ValidationFailedError("Integrasi ini tidak memakai OAuth.")


async def revoke_oauth_token(provider: str, access_token: str) -> None:
    """Mencabut token Google bila memungkinkan; kegagalan tidak menggagalkan logout lokal."""
    if not access_token or provider not in ("google_calendar", "gmail"):
        return
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            await client.post(GOOGLE_REVOKE_URL, data={"token": access_token})
    except httpx.HTTPError:
        return


def _admin_user(user_id: UUID) -> AuthenticatedUser:
    """Identitas pengguna untuk request service role (token tidak dipakai)."""
    return AuthenticatedUser(id=user_id, access_token="")


async def get_connection(
    db: DatabaseClient,
    user_id: UUID,
    provider: str,
) -> dict[str, Any] | None:
    rows = await db.select(
        "integration_connections",
        _admin_user(user_id),
        filters={"user_id": f"eq.{user_id}", "provider": f"eq.{provider}"},
        limit=1,
    )
    return rows[0] if rows else None


async def list_connections(
    db: DatabaseClient,
    user_id: UUID,
) -> dict[str, dict[str, Any]]:
    rows = await db.select(
        "integration_connections",
        _admin_user(user_id),
        filters={"user_id": f"eq.{user_id}"},
    )
    return {
        str(row["provider"]): row
        for row in rows
        if row.get("provider") and row.get("status", "connected") == "connected"
    }


async def upsert_connection(
    db: DatabaseClient,
    user_id: UUID,
    provider: str,
    payload: dict[str, Any],
) -> dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    record = {
        "user_id": str(user_id),
        "provider": provider,
        "account_label": payload.get("account_label") or "",
        "access_token": payload["access_token"],
        "refresh_token": payload.get("refresh_token"),
        "token_expires_at": payload.get("token_expires_at"),
        "scopes": payload.get("scopes") or "",
        "status": "connected",
        "connected_at": now,
    }
    existing = await get_connection(db, user_id, provider)
    if existing:
        updated = await db.update(
            "integration_connections",
            _admin_user(user_id),
            filters={"user_id": f"eq.{user_id}", "provider": f"eq.{provider}"},
            payload=record,
        )
        if updated:
            return updated[0]
    return await db.insert("integration_connections", _admin_user(user_id), record)


async def delete_connection(
    db: DatabaseClient,
    user_id: UUID,
    provider: str,
) -> list[dict[str, Any]]:
    return await db.delete(
        "integration_connections",
        _admin_user(user_id),
        filters={"user_id": f"eq.{user_id}", "provider": f"eq.{provider}"},
    )
