from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import UUID
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from app.core.auth import AuthenticatedUser
from app.core.config import Settings
from app.core.errors import DomainError, UpstreamError
from app.services.supabase_rest import DatabaseClient, create_service_db_client

DEFAULT_REMINDER_MINUTES = 60
DEFAULT_PREFERENCES: dict[str, Any] = {
    "browser_enabled": True,
    "in_app_enabled": True,
    "reminder_minutes": DEFAULT_REMINDER_MINUTES,
}

_WATZ_LABELS = {
    "Asia/Jakarta": "WIB",
    "Asia/Makassar": "WITA",
    "Asia/Jayapura": "WIT",
}


def parse_datetime(value: Any) -> datetime | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        parsed = value
    else:
        text = str(value).strip()
        if not text:
            return None
        try:
            parsed = datetime.fromisoformat(text.replace("Z", "+00:00"))
        except ValueError:
            return None
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def _zone(settings: Settings):
    try:
        return ZoneInfo(settings.notification_timezone.strip() or "Asia/Jakarta")
    except ZoneInfoNotFoundError:
        return timezone.utc


def format_due(due: datetime, settings: Settings) -> str:
    zone = _zone(settings)
    local = due.astimezone(zone)
    label = _WATZ_LABELS.get(settings.notification_timezone.strip())
    suffix = f" {label}" if label else ""
    return f"{local.strftime('%d/%m/%Y %H:%M')}{suffix}"


def _iso(value: datetime) -> str:
    return value.astimezone(timezone.utc).isoformat()


async def get_preferences_row(
    db: DatabaseClient,
    user: AuthenticatedUser,
) -> dict[str, Any] | None:
    rows = await db.select(
        "notification_preferences",
        user,
        filters={"user_id": f"eq.{user.id}"},
        limit=1,
    )
    return rows[0] if rows else None


def effective_preferences(row: dict[str, Any] | None) -> dict[str, Any]:
    if not row:
        return dict(DEFAULT_PREFERENCES)
    reminder = row.get("reminder_minutes")
    try:
        reminder_minutes = int(reminder) if reminder is not None else DEFAULT_REMINDER_MINUTES
    except (TypeError, ValueError):
        reminder_minutes = DEFAULT_REMINDER_MINUTES
    reminder_minutes = max(5, min(10080, reminder_minutes))
    return {
        "browser_enabled": bool(row.get("browser_enabled", True)),
        "in_app_enabled": bool(row.get("in_app_enabled", True)),
        "reminder_minutes": reminder_minutes,
    }


async def ensure_reminder_notifications(
    db: DatabaseClient,
    user: AuthenticatedUser,
    settings: Settings,
    now: datetime,
    *,
    preferences_row: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    """Membuat notifikasi pengingat yang belum ada untuk tugas & agenda pengguna."""
    prefs_row = (
        preferences_row
        if preferences_row is not None
        else await get_preferences_row(db, user)
    )
    prefs = effective_preferences(prefs_row)
    window = timedelta(minutes=prefs["reminder_minutes"])

    tasks = await db.select(
        "tasks",
        user,
        filters={"user_id": f"eq.{user.id}"},
    )
    events = await db.select(
        "calendar_events",
        user,
        filters={"user_id": f"eq.{user.id}"},
    )
    existing = await db.select(
        "notifications",
        user,
        filters={"user_id": f"eq.{user.id}"},
    )
    existing_keys = {str(row.get("dedupe_key") or "") for row in existing}

    candidates: list[dict[str, Any]] = []

    for task in tasks:
        if task.get("status") == "done":
            continue
        due = parse_datetime(task.get("due_at"))
        if due is None:
            continue
        due_key = _iso(due)
        due_text = format_due(due, settings)
        course = str(task.get("course") or "").strip()
        course_note = f" ({course})" if course else ""
        title = str(task.get("title") or "Tugas")

        if now >= due:
            dedupe = f"task_overdue:{task['id']}:{due_key}"
            if dedupe in existing_keys:
                continue
            candidates.append(
                {
                    "kind": "task_overdue",
                    "title": f"Tugas lewat deadline: {title}",
                    "body": (
                        f"Tugas \"{title}\"{course_note} sudah melewati deadline "
                        f"{due_text}. Segera selesaikan atau perbarui tenggatnya."
                    ),
                    "entity_type": "task",
                    "entity_id": str(task["id"]),
                    "due_at": due_key,
                    "dedupe_key": dedupe,
                }
            )
        elif due - window <= now < due:
            dedupe = f"task_due:{task['id']}:{due_key}"
            if dedupe in existing_keys:
                continue
            candidates.append(
                {
                    "kind": "task_due",
                    "title": f"Deadline tugas: {title}",
                    "body": (
                        f"Tugas \"{title}\"{course_note} jatuh tempo {due_text}. "
                        "Siapkan pengerjaanmu sekarang."
                    ),
                    "entity_type": "task",
                    "entity_id": str(task["id"]),
                    "due_at": due_key,
                    "dedupe_key": dedupe,
                }
            )

    for event in events:
        starts_at = parse_datetime(event.get("starts_at"))
        if starts_at is None:
            continue
        if starts_at < now - timedelta(minutes=15):
            continue
        if starts_at - window > now:
            continue
        starts_key = _iso(starts_at)
        dedupe = f"event_reminder:{event['id']}:{starts_key}"
        if dedupe in existing_keys:
            continue
        title = str(event.get("title") or "Agenda")
        location = str(event.get("location") or "").strip()
        location_note = f" di {location}" if location else ""
        candidates.append(
            {
                "kind": "event_reminder",
                "title": f"Agenda segera: {title}",
                "body": (
                    f"Agenda \"{title}\"{location_note} dimulai "
                    f"{format_due(starts_at, settings)}."
                ),
                "entity_type": "calendar_event",
                "entity_id": str(event["id"]),
                "due_at": starts_key,
                "dedupe_key": dedupe,
            }
        )

    created: list[dict[str, Any]] = []
    for item in candidates:
        payload = {
            "user_id": str(user.id),
            **item,
        }
        try:
            row = await db.insert("notifications", user, payload)
        except UpstreamError:
            # Balapan dengan permintaan lain: unique (user_id, dedupe_key) menolak duplikat.
            continue
        created.append(row)
    return created


async def sync_user_notifications(
    db: DatabaseClient,
    settings: Settings,
    user: AuthenticatedUser,
    now: datetime | None = None,
) -> dict[str, Any]:
    """Menyinkronkan pengingat tugas dan agenda untuk notifikasi web."""
    current = now or datetime.now(timezone.utc)
    prefs_row = await get_preferences_row(db, user)

    await ensure_reminder_notifications(
        db,
        user,
        settings,
        current,
        preferences_row=prefs_row,
    )

    notifications = await db.select(
        "notifications",
        user,
        filters={"user_id": f"eq.{user.id}"},
        order="created_at.desc",
        limit=100,
    )
    unread_count = sum(1 for row in notifications if not row.get("read_at"))

    return {
        "notifications": notifications,
        "unread_count": unread_count,
        "checked_at": current,
    }


async def run_scheduler_cycle(
    settings: Settings,
    now: datetime | None = None,
) -> dict[str, int]:
    """Menyinkronkan notifikasi web untuk semua pengguna yang punya preferensi."""
    if not settings.is_supabase_admin_configured:
        return {"users": 0, "notifications": 0}
    db = create_service_db_client(settings)
    system_user = AuthenticatedUser(
        id=UUID(int=0),
        access_token=settings.supabase_service_role_key.strip(),
    )
    prefs_rows = await db.select("notification_preferences", system_user)
    current = now or datetime.now(timezone.utc)
    processed = 0
    created = 0
    for row in prefs_rows:
        raw_user_id = row.get("user_id")
        if not raw_user_id:
            continue
        try:
            user = AuthenticatedUser(
                id=UUID(str(raw_user_id)),
                access_token=settings.supabase_service_role_key.strip(),
            )
        except ValueError:
            continue
        try:
            result = await sync_user_notifications(db, settings, user, current)
        except DomainError:
            continue
        processed += 1
        created += len(result["notifications"])
    return {"users": processed, "notifications": created}
