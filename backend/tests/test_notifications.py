from datetime import datetime, timedelta, timezone
from uuid import uuid4

from app.core.config import Settings
from tests.conftest import USER_A, USER_B, InMemorySupabaseClient, build_test_client


def _settings() -> Settings:
    return Settings(
        _env_file=None,
        supabase_url="https://example.supabase.co",
        supabase_anon_key="anon-test-key",
        openrouter_base_url="https://openrouter.ai/api/v1",
        openrouter_api_key="router-test-key",
        openrouter_default_model="nvidia/nemotron-3-ultra-550b-a55b:free",
        notification_timezone="Asia/Jakarta",
    )


def _iso(delta: timedelta) -> str:
    return (datetime.now(timezone.utc) + delta).isoformat()


def _seed_task(
    db: InMemorySupabaseClient,
    *,
    title: str,
    due_at: str | None,
    status: str = "todo",
) -> str:
    task_id = str(uuid4())
    db.tables["tasks"].append(
        {
            "id": task_id,
            "user_id": str(USER_A),
            "title": title,
            "description": None,
            "course": "Metode Penelitian",
            "due_at": due_at,
            "priority": "medium",
            "status": status,
            "source": "manual",
            "completed_at": None,
            "created_at": _iso(timedelta(days=-1)),
            "updated_at": _iso(timedelta(days=-1)),
        }
    )
    return task_id


def _seed_event(db: InMemorySupabaseClient, *, title: str, starts_at: str) -> str:
    event_id = str(uuid4())
    db.tables["calendar_events"].append(
        {
            "id": event_id,
            "user_id": str(USER_A),
            "title": title,
            "description": None,
            "starts_at": starts_at,
            "ends_at": _iso(timedelta(hours=1)),
            "all_day": False,
            "location": "Ruang 3",
            "source": "local",
            "external_event_id": None,
            "task_id": None,
            "created_at": _iso(timedelta(days=-1)),
            "updated_at": _iso(timedelta(days=-1)),
        }
    )
    return event_id


def test_preferences_defaults_and_validation(
    fake_db: InMemorySupabaseClient,
) -> None:
    client, _, _ = build_test_client(db=fake_db, settings=_settings())

    initial = client.get("/api/v1/notifications/preferences")
    assert initial.status_code == 200
    assert initial.json()["browser_enabled"] is True
    assert initial.json()["in_app_enabled"] is True
    assert initial.json()["reminder_minutes"] == 60
    assert "whatsapp_phone" not in initial.json()

    invalid = client.put(
        "/api/v1/notifications/preferences",
        json={
            "browser_enabled": True,
            "in_app_enabled": True,
            "reminder_minutes": 1,
        },
    )
    assert invalid.status_code == 422

    saved = client.put(
        "/api/v1/notifications/preferences",
        json={
            "browser_enabled": False,
            "in_app_enabled": True,
            "reminder_minutes": 30,
        },
    )
    assert saved.status_code == 200
    body = saved.json()
    assert body["browser_enabled"] is False
    assert body["in_app_enabled"] is True
    assert body["reminder_minutes"] == 30
    assert body["updated_at"] is not None
    assert client.get("/api/v1/notifications/preferences").json()[
        "reminder_minutes"
    ] == 30


def test_sync_creates_idempotent_notifications(
    fake_db: InMemorySupabaseClient,
) -> None:
    client, _, _ = build_test_client(db=fake_db, settings=_settings())
    due_task_id = _seed_task(
        fake_db, title="Laporan akhir", due_at=_iso(timedelta(minutes=30))
    )
    overdue_task_id = _seed_task(
        fake_db, title="Kuis terlambat", due_at=_iso(timedelta(hours=-2))
    )
    _seed_task(
        fake_db,
        title="Sudah selesai",
        due_at=_iso(timedelta(minutes=20)),
        status="done",
    )
    _seed_task(fake_db, title="Tanpa deadline", due_at=None)
    _seed_task(fake_db, title="Minggu depan", due_at=_iso(timedelta(days=7)))
    event_id = _seed_event(
        fake_db, title="Seminar", starts_at=_iso(timedelta(minutes=20))
    )

    prefs = client.put(
        "/api/v1/notifications/preferences",
        json={
            "browser_enabled": True,
            "in_app_enabled": True,
            "reminder_minutes": 60,
        },
    )
    assert prefs.status_code == 200

    first = client.post("/api/v1/notifications/sync")
    assert first.status_code == 200
    data = first.json()
    assert data["unread_count"] == 3
    assert "whatsapp_sent" not in data
    kinds = {row["kind"] for row in data["notifications"]}
    assert kinds == {"task_due", "task_overdue", "event_reminder"}
    entity_ids = {row["entity_id"] for row in data["notifications"]}
    assert {due_task_id, overdue_task_id, event_id} <= entity_ids

    second = client.post("/api/v1/notifications/sync")
    assert second.status_code == 200
    second_data = second.json()
    assert len(second_data["notifications"]) == 3
    assert second_data["unread_count"] == 3

    listed = client.get("/api/v1/notifications")
    assert listed.status_code == 200
    assert len(listed.json()) == 3
    unread = client.get("/api/v1/notifications/unread-count")
    assert unread.json() == {"count": 3}

    notification_id = listed.json()[0]["id"]
    read_res = client.patch(f"/api/v1/notifications/{notification_id}/read")
    assert read_res.status_code == 200
    assert read_res.json()["read_at"] is not None
    assert client.get("/api/v1/notifications/unread-count").json() == {"count": 2}

    read_all = client.post("/api/v1/notifications/read-all")
    assert read_all.status_code == 200
    assert read_all.json() == {"updated": 3}
    assert client.get("/api/v1/notifications/unread-count").json() == {"count": 0}

    deleted = client.delete(f"/api/v1/notifications/{notification_id}")
    assert deleted.status_code == 204
    assert len(client.get("/api/v1/notifications").json()) == 2


def test_notifications_user_isolation(fake_db: InMemorySupabaseClient) -> None:
    client_a, _, _ = build_test_client(
        user_id=USER_A, db=fake_db, settings=_settings()
    )
    client_b, _, _ = build_test_client(
        user_id=USER_B, db=fake_db, settings=_settings()
    )
    _seed_task(fake_db, title="Tugas A", due_at=_iso(timedelta(minutes=10)))

    assert client_a.post("/api/v1/notifications/sync").status_code == 200
    assert len(client_a.get("/api/v1/notifications").json()) == 1
    assert client_b.get("/api/v1/notifications").json() == []
    assert client_b.get("/api/v1/notifications/preferences").json()[
        "reminder_minutes"
    ] == 60


def test_scheduler_endpoint_requires_secret(
    fake_db: InMemorySupabaseClient,
) -> None:
    client, _, _ = build_test_client(db=fake_db, settings=_settings())
    res = client.post("/api/v1/notifications/scheduler/run")
    assert res.status_code == 401
