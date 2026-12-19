from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.errors import NotFoundError
from app.schemas.notes import NoteCreate, NoteOut, NoteUpdate
from app.services.activity import record_activity
from app.services.supabase_rest import DatabaseClient, get_db_client

router = APIRouter(prefix="/api/v1/notes", tags=["notes"])


@router.get("", response_model=list[NoteOut])
async def list_notes(
    q: str | None = Query(default=None, max_length=100),
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> list[dict[str, Any]]:
    or_filter = None
    if q and q.strip():
        term = q.strip().replace(",", " ")
        or_filter = f"(title.ilike.*{term}*,content.ilike.*{term}*)"
    return await db.select(
        "notes",
        user,
        filters={"user_id": f"eq.{user.id}"},
        or_filter=or_filter,
        order="updated_at.desc",
    )


@router.post("", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
async def create_note(
    body: NoteCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> dict[str, Any]:
    created = await db.insert(
        "notes",
        user,
        {
            "user_id": str(user.id),
            "title": body.title,
            "content": body.content,
            "course": body.course,
            "tags": body.tags,
        },
    )
    await record_activity(
        db,
        user,
        category="note",
        action="created",
        entity_id=created["id"],
        summary=f"Membuat catatan '{created['title']}'.",
    )
    return created


@router.patch("/{note_id}", response_model=NoteOut)
async def update_note(
    note_id: UUID,
    body: NoteUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> dict[str, Any]:
    updates = body.model_dump(exclude_unset=True)
    if not updates:
        existing = await db.select(
            "notes",
            user,
            filters={"id": f"eq.{note_id}", "user_id": f"eq.{user.id}"},
            limit=1,
        )
        if not existing:
            raise NotFoundError("Catatan tidak ditemukan.")
        return existing[0]

    updated = await db.update(
        "notes",
        user,
        filters={"id": f"eq.{note_id}", "user_id": f"eq.{user.id}"},
        payload=updates,
    )
    if not updated:
        raise NotFoundError("Catatan tidak ditemukan.")
    note = updated[0]
    await record_activity(
        db,
        user,
        category="note",
        action="updated",
        entity_id=note["id"],
        summary=f"Memperbarui catatan '{note['title']}'.",
    )
    return note


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_note(
    note_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> None:
    deleted = await db.delete(
        "notes",
        user,
        filters={"id": f"eq.{note_id}", "user_id": f"eq.{user.id}"},
    )
    if not deleted:
        raise NotFoundError("Catatan tidak ditemukan.")
    await record_activity(
        db,
        user,
        category="note",
        action="deleted",
        entity_id=note_id,
        summary=f"Menghapus catatan '{deleted[0].get('title', note_id)}'.",
    )
