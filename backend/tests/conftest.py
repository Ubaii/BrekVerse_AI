from collections import defaultdict
from datetime import datetime, timezone
from typing import Any
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from app.core.auth import AuthenticatedUser, get_current_user, get_optional_user
from app.core.config import Settings, get_settings
from app.core.errors import ServiceUnavailableError, UpstreamError
from app.main import create_app
from app.services.ai_gateway import get_ai_gateway
from app.services.supabase_rest import get_db_client, get_service_db_client

USER_A = UUID("11111111-1111-1111-1111-111111111111")
USER_B = UUID("22222222-2222-2222-2222-222222222222")


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _matches_filters(
    row: dict[str, Any],
    filters: dict[str, str] | None,
    or_filter: str | None,
) -> bool:
    if filters:
        for key, expr in filters.items():
            if expr.startswith("eq."):
                expected = expr[3:]
                if str(row.get(key)) != expected:
                    return False
    if or_filter and or_filter.startswith("(") and or_filter.endswith(")"):
        parts = or_filter[1:-1].split(",")
        matched_any = False
        for part in parts:
            if ".ilike." in part:
                field, pattern = part.split(".ilike.", 1)
                needle = pattern.strip("*").lower()
                if needle in str(row.get(field) or "").lower():
                    matched_any = True
                    break
        if not matched_any:
            return False
    return True


class InMemorySupabaseClient:
    """Simulasi Supabase PostgREST + Storage dengan isolasi RLS per user_id."""

    def __init__(self) -> None:
        self.tables: dict[str, list[dict[str, Any]]] = defaultdict(list)
        self.storage: dict[tuple[str, str], bytes] = {}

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
        rows = [
            dict(row)
            for row in self.tables[table]
            if str(row.get("user_id")) == str(user.id)
            and _matches_filters(row, filters, or_filter)
        ]
        if order:
            field, _, direction = order.partition(".")
            rows.sort(
                key=lambda item: str(item.get(field) or ""),
                reverse=(direction == "desc"),
            )
        if limit is not None:
            rows = rows[:limit]
        return rows

    async def insert(
        self,
        table: str,
        user: AuthenticatedUser,
        payload: dict[str, Any],
    ) -> dict[str, Any]:
        now = _now_iso()
        record = dict(payload)
        record.setdefault("id", str(uuid4()))
        record["user_id"] = str(user.id)
        record.setdefault("created_at", now)
        if table not in ("messages", "activity_logs"):
            record.setdefault("updated_at", now)
        self.tables[table].append(record)
        return dict(record)

    async def update(
        self,
        table: str,
        user: AuthenticatedUser,
        *,
        filters: dict[str, str],
        payload: dict[str, Any],
    ) -> list[dict[str, Any]]:
        updated_rows: list[dict[str, Any]] = []
        now = _now_iso()
        for row in self.tables[table]:
            if str(row.get("user_id")) != str(user.id):
                continue
            if not _matches_filters(row, filters, None):
                continue
            row.update(payload)
            row["updated_at"] = now
            updated_rows.append(dict(row))
        return updated_rows

    async def delete(
        self,
        table: str,
        user: AuthenticatedUser,
        *,
        filters: dict[str, str],
    ) -> list[dict[str, Any]]:
        kept: list[dict[str, Any]] = []
        deleted: list[dict[str, Any]] = []
        for row in self.tables[table]:
            if str(row.get("user_id")) == str(user.id) and _matches_filters(
                row, filters, None
            ):
                deleted.append(dict(row))
            else:
                kept.append(row)
        self.tables[table] = kept
        return deleted

    async def upload_storage_object(
        self,
        bucket: str,
        path: str,
        content: bytes,
        content_type: str,
        user: AuthenticatedUser,
    ) -> str:
        assert path.startswith(f"{user.id}/")
        self.storage[(bucket, path)] = content
        return path

    async def delete_storage_object(
        self,
        bucket: str,
        path: str,
        user: AuthenticatedUser,
    ) -> None:
        assert path.startswith(f"{user.id}/")
        self.storage.pop((bucket, path), None)


class InMemoryServiceSupabaseClient:
    """Simulasi klien service_role: lintas pengguna, tetap memakai filter eksplisit."""

    def __init__(self, base: InMemorySupabaseClient) -> None:
        self._base = base
        self.tables = base.tables
        self.storage = base.storage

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
        rows = [
            dict(row)
            for row in self.tables[table]
            if _matches_filters(row, filters, or_filter)
        ]
        if order:
            field, _, direction = order.partition(".")
            rows.sort(
                key=lambda item: str(item.get(field) or ""),
                reverse=(direction == "desc"),
            )
        if limit is not None:
            rows = rows[:limit]
        return rows

    async def insert(
        self,
        table: str,
        user: AuthenticatedUser,
        payload: dict[str, Any],
    ) -> dict[str, Any]:
        now = _now_iso()
        record = dict(payload)
        record.setdefault("id", str(uuid4()))
        record.setdefault("user_id", str(user.id))
        record.setdefault("created_at", now)
        if table not in ("messages", "activity_logs"):
            record.setdefault("updated_at", now)
        self.tables[table].append(record)
        return dict(record)

    async def update(
        self,
        table: str,
        user: AuthenticatedUser,
        *,
        filters: dict[str, str],
        payload: dict[str, Any],
    ) -> list[dict[str, Any]]:
        updated_rows: list[dict[str, Any]] = []
        now = _now_iso()
        for row in self.tables[table]:
            if not _matches_filters(row, filters, None):
                continue
            row.update(payload)
            row["updated_at"] = now
            updated_rows.append(dict(row))
        return updated_rows

    async def delete(
        self,
        table: str,
        user: AuthenticatedUser,
        *,
        filters: dict[str, str],
    ) -> list[dict[str, Any]]:
        kept: list[dict[str, Any]] = []
        deleted: list[dict[str, Any]] = []
        for row in self.tables[table]:
            if _matches_filters(row, filters, None):
                deleted.append(dict(row))
            else:
                kept.append(row)
        self.tables[table] = kept
        return deleted

    async def upload_storage_object(
        self,
        bucket: str,
        path: str,
        content: bytes,
        content_type: str,
        user: AuthenticatedUser,
    ) -> str:
        return await self._base.upload_storage_object(
            bucket, path, content, content_type, user
        )

    async def delete_storage_object(
        self,
        bucket: str,
        path: str,
        user: AuthenticatedUser,
    ) -> None:
        await self._base.delete_storage_object(bucket, path, user)


class FakeAIGateway:
    """Mock OpenRouter AI Gateway untuk mode normal, belum aktif, atau gagal."""

    def __init__(
        self,
        *,
        reply: str = "Ringkasan siap: fokus pada deadline terdekat.",
        mode: str = "ok",
    ) -> None:
        self.reply = reply
        self.mode = mode
        self.calls: list[list[dict[str, str]]] = []

    async def complete(
        self,
        messages: list[dict[str, str]],
        *,
        model: str | None = None,
        temperature: float = 0.2,
    ) -> str:
        self.calls.append(messages)
        if self.mode == "unconfigured":
            raise ServiceUnavailableError("OpenRouter AI Gateway belum dikonfigurasi.")
        if self.mode == "upstream_error":
            raise UpstreamError("OpenRouter AI Gateway mengembalikan status 502.")
        return self.reply


def build_test_client(
    *,
    user_id: UUID = USER_A,
    db: InMemorySupabaseClient | None = None,
    ai_gateway: FakeAIGateway | None = None,
    settings: Settings | None = None,
    optional_signed_in: bool = True,
) -> tuple[TestClient, InMemorySupabaseClient, FakeAIGateway]:
    active_db = db or InMemorySupabaseClient()
    active_ai = ai_gateway or FakeAIGateway()
    active_settings = settings or Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_anon_key="anon-test-key",
        openrouter_base_url="https://openrouter.ai/api/v1",
        openrouter_api_key="router-test-key",
        openrouter_default_model="nvidia/nemotron-3-ultra-550b-a55b:free",
    )

    app = create_app(active_settings)
    user = AuthenticatedUser(
        id=user_id,
        email=f"{str(user_id)[:8]}@example.com",
        full_name="Mahasiswa Uji",
        access_token=f"token-{user_id}",
    )

    app.dependency_overrides[get_settings] = lambda: active_settings
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_optional_user] = (
        (lambda: user) if optional_signed_in else (lambda: None)
    )
    service_db = InMemoryServiceSupabaseClient(active_db)
    app.dependency_overrides[get_db_client] = lambda: active_db
    app.dependency_overrides[get_service_db_client] = lambda: service_db
    app.dependency_overrides[get_ai_gateway] = lambda: active_ai

    return TestClient(app), active_db, active_ai


@pytest.fixture
def fake_db() -> InMemorySupabaseClient:
    return InMemorySupabaseClient()
