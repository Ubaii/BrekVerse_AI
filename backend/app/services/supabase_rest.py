from typing import Any, Protocol
from urllib.parse import quote

import httpx
from fastapi import Depends

from app.core.auth import AuthenticatedUser
from app.core.config import Settings, get_settings
from app.core.errors import ServiceUnavailableError, UpstreamError


class DatabaseClient(Protocol):
    """Kontrak layanan database terautentikasi (PostgREST / Storage)."""

    async def select(
        self,
        table: str,
        user: AuthenticatedUser,
        *,
        filters: dict[str, str] | None = None,
        or_filter: str | None = None,
        order: str | None = None,
        limit: int | None = None,
    ) -> list[dict[str, Any]]: ...

    async def insert(
        self,
        table: str,
        user: AuthenticatedUser,
        payload: dict[str, Any],
    ) -> dict[str, Any]: ...

    async def update(
        self,
        table: str,
        user: AuthenticatedUser,
        *,
        filters: dict[str, str],
        payload: dict[str, Any],
    ) -> list[dict[str, Any]]: ...

    async def delete(
        self,
        table: str,
        user: AuthenticatedUser,
        *,
        filters: dict[str, str],
    ) -> list[dict[str, Any]]: ...

    async def upload_storage_object(
        self,
        bucket: str,
        path: str,
        content: bytes,
        content_type: str,
        user: AuthenticatedUser,
    ) -> str: ...

    async def delete_storage_object(
        self,
        bucket: str,
        path: str,
        user: AuthenticatedUser,
    ) -> None: ...


class SupabaseRestClient:
    """Klien async PostgREST & Storage Supabase menggunakan JWT pengguna + RLS."""

    def __init__(self, settings: Settings, *, use_service_role: bool = False) -> None:
        self._settings = settings
        self._use_service_role = use_service_role

    def _ensure_configured(self) -> None:
        if self._use_service_role:
            if not self._settings.is_supabase_admin_configured:
                raise ServiceUnavailableError(
                    "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi untuk tugas admin.",
                )
            return
        if not self._settings.is_supabase_configured:
            raise ServiceUnavailableError(
                "Supabase belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_ANON_KEY.",
            )

    def _api_key(self) -> str:
        if self._use_service_role:
            return self._settings.supabase_service_role_key.strip()
        return self._settings.supabase_anon_key

    def _rest_headers(
        self,
        user: AuthenticatedUser,
        *,
        prefer: str | None = None,
    ) -> dict[str, str]:
        headers = {
            "apikey": self._api_key(),
            "Authorization": (
                f"Bearer {self._api_key()}"
                if self._use_service_role
                else f"Bearer {user.access_token}"
            ),
            "Content-Type": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        return headers

    def _rest_url(self, table: str) -> str:
        return f"{self._settings.supabase_url.rstrip('/')}/rest/v1/{table}"

    async def _request(
        self,
        method: str,
        url: str,
        *,
        headers: dict[str, str],
        params: list[tuple[str, str]] | None = None,
        json_body: dict[str, Any] | None = None,
        content: bytes | None = None,
    ) -> httpx.Response:
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.request(
                    method,
                    url,
                    headers=headers,
                    params=params,
                    json=json_body,
                    content=content,
                )
        except httpx.HTTPError as exc:
            raise UpstreamError("Gagal menghubungi layanan database Supabase.") from exc

        if response.status_code >= 400:
            raise UpstreamError(
                f"Permintaan ke database Supabase gagal (status {response.status_code}).",
            )

        return response

    async def select(
        self,
        table: str,
        user: AuthenticatedUser,
        *,
        filters: dict[str, str] | None = None,
        or_filter: str | None = None,
        order: str | None = None,
        limit: int | None = None,
    ) -> list[dict[str, Any]]:
        self._ensure_configured()
        params: list[tuple[str, str]] = [("select", "*")]
        if filters:
            for key, value in filters.items():
                params.append((key, value))
        if or_filter:
            params.append(("or", or_filter))
        if order:
            params.append(("order", order))
        if limit is not None:
            params.append(("limit", str(limit)))

        response = await self._request(
            "GET",
            self._rest_url(table),
            headers=self._rest_headers(user),
            params=params,
        )
        data = response.json()
        return data if isinstance(data, list) else []

    async def insert(
        self,
        table: str,
        user: AuthenticatedUser,
        payload: dict[str, Any],
    ) -> dict[str, Any]:
        self._ensure_configured()
        response = await self._request(
            "POST",
            self._rest_url(table),
            headers=self._rest_headers(user, prefer="return=representation"),
            json_body=payload,
        )
        data = response.json()
        if isinstance(data, list) and data:
            return data[0]
        if isinstance(data, dict):
            return data
        raise UpstreamError("Respons insert Supabase tidak mengembalikan data.")

    async def update(
        self,
        table: str,
        user: AuthenticatedUser,
        *,
        filters: dict[str, str],
        payload: dict[str, Any],
    ) -> list[dict[str, Any]]:
        self._ensure_configured()
        params = [(key, value) for key, value in filters.items()]
        response = await self._request(
            "PATCH",
            self._rest_url(table),
            headers=self._rest_headers(user, prefer="return=representation"),
            params=params,
            json_body=payload,
        )
        data = response.json()
        return data if isinstance(data, list) else []

    async def delete(
        self,
        table: str,
        user: AuthenticatedUser,
        *,
        filters: dict[str, str],
    ) -> list[dict[str, Any]]:
        self._ensure_configured()
        params = [(key, value) for key, value in filters.items()]
        response = await self._request(
            "DELETE",
            self._rest_url(table),
            headers=self._rest_headers(user, prefer="return=representation"),
            params=params,
        )
        data = response.json()
        return data if isinstance(data, list) else []

    async def upload_storage_object(
        self,
        bucket: str,
        path: str,
        content: bytes,
        content_type: str,
        user: AuthenticatedUser,
    ) -> str:
        self._ensure_configured()
        encoded_path = "/".join(quote(part, safe="") for part in path.split("/"))
        url = f"{self._settings.supabase_url.rstrip('/')}/storage/v1/object/{bucket}/{encoded_path}"
        headers = {
            "apikey": self._api_key(),
            "Authorization": (
                f"Bearer {self._api_key()}"
                if self._use_service_role
                else f"Bearer {user.access_token}"
            ),
            "Content-Type": content_type or "application/octet-stream",
            "x-upsert": "false",
        }
        await self._request("POST", url, headers=headers, content=content)
        return path

    async def delete_storage_object(
        self,
        bucket: str,
        path: str,
        user: AuthenticatedUser,
    ) -> None:
        self._ensure_configured()
        encoded_path = "/".join(quote(part, safe="") for part in path.split("/"))
        url = f"{self._settings.supabase_url.rstrip('/')}/storage/v1/object/{bucket}/{encoded_path}"
        headers = {
            "apikey": self._api_key(),
            "Authorization": (
                f"Bearer {self._api_key()}"
                if self._use_service_role
                else f"Bearer {user.access_token}"
            ),
        }
        await self._request("DELETE", url, headers=headers)


def get_db_client(settings: Settings = Depends(get_settings)) -> DatabaseClient:
    """Provider dependency DatabaseClient untuk FastAPI routers."""
    return SupabaseRestClient(settings)


def create_service_db_client(settings: Settings) -> SupabaseRestClient:
    """Klien lintas pengguna untuk penjadwal latar (butuh service role key)."""
    return SupabaseRestClient(settings, use_service_role=True)


def get_service_db_client(settings: Settings = Depends(get_settings)) -> DatabaseClient:
    """Provider dependency DatabaseClient dengan service role key."""
    return create_service_db_client(settings)
