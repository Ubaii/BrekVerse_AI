from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Query, status

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.config import Settings, get_settings
from app.core.errors import NotFoundError, UnauthorizedError
from app.schemas.notifications import (
    NotificationOut,
    NotificationPreferencesIn,
    NotificationPreferencesOut,
    NotificationSyncOut,
)
from app.services.notifications import (
    effective_preferences,
    get_preferences_row,
    run_scheduler_cycle,
    sync_user_notifications,
)
from app.services.supabase_rest import DatabaseClient, get_db_client

router = APIRouter(prefix="/api/v1/notifications", tags=["notifications"])


def _preferences_out(
    user: AuthenticatedUser,
    row: dict[str, Any] | None,
) -> NotificationPreferencesOut:
    prefs = effective_preferences(row)
    return NotificationPreferencesOut(
        user_id=user.id,
        browser_enabled=prefs["browser_enabled"],
        in_app_enabled=prefs["in_app_enabled"],
        reminder_minutes=prefs["reminder_minutes"],
        updated_at=row.get("updated_at") if row else None,
    )


@router.get("", response_model=list[NotificationOut])
async def list_notifications(
    unread_only: bool = Query(default=False),
    limit: int = Query(default=50, ge=1, le=100),
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> list[dict[str, Any]]:
    rows = await db.select(
        "notifications",
        user,
        filters={"user_id": f"eq.{user.id}"},
        order="created_at.desc",
        limit=limit,
    )
    if unread_only:
        rows = [row for row in rows if not row.get("read_at")]
    return rows


@router.get("/unread-count")
async def unread_count(
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> dict[str, int]:
    rows = await db.select(
        "notifications",
        user,
        filters={"user_id": f"eq.{user.id}"},
        limit=100,
    )
    return {"count": sum(1 for row in rows if not row.get("read_at"))}


@router.post("/sync", response_model=NotificationSyncOut)
async def sync_notifications(
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    return await sync_user_notifications(db, settings, user)


@router.post("/read-all")
async def mark_all_read(
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> dict[str, int]:
    now = datetime.now(timezone.utc).isoformat()
    rows = await db.update(
        "notifications",
        user,
        filters={"user_id": f"eq.{user.id}"},
        payload={"read_at": now},
    )
    return {"updated": len(rows)}


@router.patch("/{notification_id}/read", response_model=NotificationOut)
async def mark_notification_read(
    notification_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> dict[str, Any]:
    existing = await db.select(
        "notifications",
        user,
        filters={"id": f"eq.{notification_id}", "user_id": f"eq.{user.id}"},
        limit=1,
    )
    if not existing:
        raise NotFoundError("Notifikasi tidak ditemukan.")
    if existing[0].get("read_at"):
        return existing[0]
    now = datetime.now(timezone.utc).isoformat()
    updated = await db.update(
        "notifications",
        user,
        filters={"id": f"eq.{notification_id}", "user_id": f"eq.{user.id}"},
        payload={"read_at": now},
    )
    if not updated:
        raise NotFoundError("Notifikasi tidak ditemukan.")
    return updated[0]


@router.delete("/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_notification(
    notification_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> None:
    deleted = await db.delete(
        "notifications",
        user,
        filters={"id": f"eq.{notification_id}", "user_id": f"eq.{user.id}"},
    )
    if not deleted:
        raise NotFoundError("Notifikasi tidak ditemukan.")


@router.get("/preferences", response_model=NotificationPreferencesOut)
async def get_preferences(
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> NotificationPreferencesOut:
    row = await get_preferences_row(db, user)
    return _preferences_out(user, row)


@router.put("/preferences", response_model=NotificationPreferencesOut)
async def put_preferences(
    body: NotificationPreferencesIn,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> NotificationPreferencesOut:
    payload = {
        "user_id": str(user.id),
        "browser_enabled": body.browser_enabled,
        "in_app_enabled": body.in_app_enabled,
        "reminder_minutes": body.reminder_minutes,
    }
    existing = await get_preferences_row(db, user)
    if existing:
        updated = await db.update(
            "notification_preferences",
            user,
            filters={"user_id": f"eq.{user.id}"},
            payload=payload,
        )
        row = updated[0] if updated else existing
    else:
        row = await db.insert("notification_preferences", user, payload)
    return _preferences_out(user, row)


@router.post("/scheduler/run")
async def run_scheduler(
    x_cron_secret: str | None = Header(default=None, alias="X-Cron-Secret"),
    settings: Settings = Depends(get_settings),
) -> dict[str, int]:
    secret = settings.notification_dispatch_secret.strip()
    if not secret or x_cron_secret != secret:
        raise UnauthorizedError(
            "Endpoint penjadwal membutuhkan header X-Cron-Secret yang cocok.",
        )
    return await run_scheduler_cycle(settings)
