from typing import Annotated
from uuid import UUID

import httpx
from fastapi import Depends, Header
from pydantic import BaseModel

from app.core.config import Settings, get_settings
from app.core.errors import ServiceUnavailableError, UnauthorizedError


class AuthenticatedUser(BaseModel):
    """Representasi pengguna terautentikasi dari Supabase Auth."""

    id: UUID
    email: str | None = None
    full_name: str | None = None
    access_token: str


def extract_bearer_token(authorization: str | None) -> str:
    """Mengambil token JWT dari header Authorization Bearer."""
    if not authorization:
        raise UnauthorizedError("Header Authorization Bearer diperlukan.")
    parts = authorization.strip().split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
        raise UnauthorizedError("Format header Authorization harus 'Bearer <token>'.")
    return parts[1].strip()


async def verify_supabase_token(
    token: str,
    settings: Settings,
) -> AuthenticatedUser:
    """Memverifikasi JWT pengguna ke endpoint Supabase Auth."""
    if not settings.is_supabase_configured:
        raise ServiceUnavailableError(
            "Supabase belum dikonfigurasi di backend. Isi SUPABASE_URL dan SUPABASE_ANON_KEY.",
        )

    url = f"{settings.supabase_url.rstrip('/')}/auth/v1/user"
    headers = {
        "apikey": settings.supabase_anon_key,
        "Authorization": f"Bearer {token}",
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, headers=headers)
    except httpx.HTTPError as exc:
        raise ServiceUnavailableError(
            "Tidak dapat menghubungi layanan autentikasi Supabase.",
        ) from exc

    if response.status_code in (401, 403):
        raise UnauthorizedError("Sesi tidak valid atau sudah berakhir.")
    if response.status_code >= 400:
        raise ServiceUnavailableError("Layanan autentikasi Supabase sedang bermasalah.")

    payload = response.json()
    raw_id = payload.get("id")
    if not raw_id:
        raise UnauthorizedError("Token pengguna tidak memuat identitas yang valid.")

    metadata = payload.get("user_metadata") or {}
    full_name = metadata.get("full_name") if isinstance(metadata, dict) else None

    return AuthenticatedUser(
        id=UUID(str(raw_id)),
        email=payload.get("email"),
        full_name=full_name.strip() if isinstance(full_name, str) and full_name.strip() else None,
        access_token=token,
    )


async def get_current_user(
    authorization: Annotated[str | None, Header()] = None,
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser:
    """Dependency FastAPI untuk endpoint yang membutuhkan autentikasi pengguna."""
    token = extract_bearer_token(authorization)
    return await verify_supabase_token(token, settings)


async def get_optional_user(
    authorization: Annotated[str | None, Header()] = None,
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser | None:
    """Untuk endpoint publik yang menampilkan status tambahan bila pengguna masuk."""
    if authorization is None or not authorization.strip():
        return None
    token = extract_bearer_token(authorization)
    return await verify_supabase_token(token, settings)
