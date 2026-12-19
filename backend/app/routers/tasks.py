from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.errors import NotFoundError
from app.schemas.tasks import TaskCreate, TaskOut, TaskStatus, TaskUpdate
from app.services.activity import record_activity
from app.services.supabase_rest import DatabaseClient, get_db_client

router = APIRouter(prefix="/api/v1/tasks", tags=["tasks"])


@router.get("", response_model=list[TaskOut])
async def list_tasks(
    status_filter: TaskStatus | None = Query(default=None, alias="status"),
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> list[dict[str, Any]]:
    filters: dict[str, str] = {"user_id": f"eq.{user.id}"}
    if status_filter is not None:
        filters["status"] = f"eq.{status_filter}"
    return await db.select("tasks", user, filters=filters, order="created_at.desc")


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create_task(
    body: TaskCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "user_id": str(user.id),
        "title": body.title,
        "description": body.description,
        "course": body.course,
        "due_at": body.due_at.isoformat() if body.due_at else None,
        "priority": body.priority,
        "status": body.status,
        "source": body.source,
        "completed_at": (
            datetime.now(timezone.utc).isoformat() if body.status == "done" else None
        ),
    }
    created = await db.insert("tasks", user, payload)
    await record_activity(
        db,
        user,
        category="task",
        action="created",
        entity_id=created["id"],
        summary=f"Menambahkan tugas '{created['title']}'.",
    )
    return created


@router.patch("/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: UUID,
    body: TaskUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> dict[str, Any]:
    updates = body.model_dump(exclude_unset=True)
    if "due_at" in updates and updates["due_at"] is not None:
        updates["due_at"] = updates["due_at"].isoformat()
    if "status" in updates:
        updates["completed_at"] = (
            datetime.now(timezone.utc).isoformat()
            if updates["status"] == "done"
            else None
        )

    if not updates:
        existing = await db.select(
            "tasks",
            user,
            filters={"id": f"eq.{task_id}", "user_id": f"eq.{user.id}"},
            limit=1,
        )
        if not existing:
            raise NotFoundError("Tugas tidak ditemukan.")
        return existing[0]

    updated = await db.update(
        "tasks",
        user,
        filters={"id": f"eq.{task_id}", "user_id": f"eq.{user.id}"},
        payload=updates,
    )
    if not updated:
        raise NotFoundError("Tugas tidak ditemukan.")
    task = updated[0]
    await record_activity(
        db,
        user,
        category="task",
        action="updated",
        entity_id=task["id"],
        summary=f"Memperbarui tugas '{task['title']}'.",
    )
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> None:
    deleted = await db.delete(
        "tasks",
        user,
        filters={"id": f"eq.{task_id}", "user_id": f"eq.{user.id}"},
    )
    if not deleted:
        raise NotFoundError("Tugas tidak ditemukan.")
    await record_activity(
        db,
        user,
        category="task",
        action="deleted",
        entity_id=task_id,
        summary=f"Menghapus tugas '{deleted[0].get('title', task_id)}'.",
    )
