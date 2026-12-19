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

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def _ensure_configured(self) -> None:
        if not self._settings.is_supabase_configured:
            raise ServiceUnavailableError(
                "Supabase belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_ANON_KEY.",
            )

    def _rest_headers(
        self,
        user: AuthenticatedUser,
        *,
        prefer: str | None = None,
    ) -> dict[str, str]:
        headers = {
            "apikey": self._settings.supabase_anon_key,
            "Authorization": f"Bearer {user.access_token}",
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
            detail = "Permintaan ke Supabase gagal."
            try:
                body = response.json()
                if isinstance(body, dict) and body.get("message"):
                    detail = str(body["message"])
            except ValueError:
                pass
            raise UpstreamError(f"Supabase error ({response.status_code}): {detail}")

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
            "apikey": self._settings.supabase_anon_key,
            "Authorization": f"Bearer {user.access_token}",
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
            "apikey": self._settings.supabase_anon_key,
            "Authorization": f"Bearer {user.access_token}",
        }
        await self._request("DELETE", url, headers=headers)


def get_db_client(settings: Settings = Depends(get_settings)) -> DatabaseClient:
    """Provider dependency DatabaseClient untuk FastAPI routers."""
    return SupabaseRestClient(settings)
