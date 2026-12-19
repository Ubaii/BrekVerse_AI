from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.errors import NotFoundError, ValidationFailedError
from app.schemas.calendar import (
    CalendarEventCreate,
    CalendarEventOut,
    CalendarEventUpdate,
)
from app.services.activity import record_activity
from app.services.supabase_rest import DatabaseClient, get_db_client

router = APIRouter(prefix="/api/v1/calendar/events", tags=["calendar"])


def _parse_dt(value: Any) -> datetime:
    if isinstance(value, datetime):
        parsed = value
    else:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


@router.get("", response_model=list[CalendarEventOut])
async def list_events(
    date_from: datetime | None = Query(default=None, alias="from"),
    date_to: datetime | None = Query(default=None, alias="to"),
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> list[dict[str, Any]]:
    rows = await db.select(
        "calendar_events",
        user,
        filters={"user_id": f"eq.{user.id}"},
        order="starts_at.asc",
    )
    if date_from is None and date_to is None:
        return rows

    normalized_from = _parse_dt(date_from) if date_from is not None else None
    normalized_to = _parse_dt(date_to) if date_to is not None else None
    filtered: list[dict[str, Any]] = []
    for row in rows:
        starts_at = _parse_dt(row["starts_at"])
        ends_at = _parse_dt(row["ends_at"])
        if normalized_from is not None and ends_at < normalized_from:
            continue
        if normalized_to is not None and starts_at > normalized_to:
            continue
        filtered.append(row)
    return filtered


@router.post("", response_model=CalendarEventOut, status_code=status.HTTP_201_CREATED)
async def create_event(
    body: CalendarEventCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> dict[str, Any]:
    created = await db.insert(
        "calendar_events",
        user,
        {
            "user_id": str(user.id),
            "title": body.title,
            "description": body.description,
            "starts_at": body.starts_at.isoformat(),
            "ends_at": body.ends_at.isoformat(),
            "all_day": body.all_day,
            "location": body.location,
            "source": body.source,
            "task_id": str(body.task_id) if body.task_id else None,
        },
    )
    await record_activity(
        db,
        user,
        category="calendar",
        action="created",
        entity_id=created["id"],
        summary=f"Menambahkan agenda '{created['title']}'.",
    )
    return created


@router.patch("/{event_id}", response_model=CalendarEventOut)
async def update_event(
    event_id: UUID,
    body: CalendarEventUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> dict[str, Any]:
    existing_list = await db.select(
        "calendar_events",
        user,
        filters={"id": f"eq.{event_id}", "user_id": f"eq.{user.id}"},
        limit=1,
    )
    if not existing_list:
        raise NotFoundError("Agenda kalender tidak ditemukan.")
    existing = existing_list[0]

    updates = body.model_dump(exclude_unset=True)
    if not updates:
        return existing

    effective_start = _parse_dt(
        updates.get("starts_at") or existing["starts_at"],
    )
    effective_end = _parse_dt(updates.get("ends_at") or existing["ends_at"])
    if effective_end < effective_start:
        raise ValidationFailedError(
            "Waktu selesai tidak boleh lebih awal dari waktu mulai.",
        )

    if "starts_at" in updates and updates["starts_at"] is not None:
        updates["starts_at"] = _parse_dt(updates["starts_at"]).isoformat()
    if "ends_at" in updates and updates["ends_at"] is not None:
        updates["ends_at"] = _parse_dt(updates["ends_at"]).isoformat()
    if "task_id" in updates and updates["task_id"] is not None:
        updates["task_id"] = str(updates["task_id"])

    updated = await db.update(
        "calendar_events",
        user,
        filters={"id": f"eq.{event_id}", "user_id": f"eq.{user.id}"},
        payload=updates,
    )
    if not updated:
        raise NotFoundError("Agenda kalender tidak ditemukan.")
    return updated[0]


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(
    event_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> None:
    deleted = await db.delete(
        "calendar_events",
        user,
        filters={"id": f"eq.{event_id}", "user_id": f"eq.{user.id}"},
    )
    if not deleted:
        raise NotFoundError("Agenda kalender tidak ditemukan.")
    await record_activity(
        db,
        user,
        category="calendar",
        action="deleted",
        entity_id=event_id,
        summary=f"Menghapus agenda '{deleted[0].get('title', event_id)}'.",
    )
