from datetime import datetime, timedelta, timezone
from typing import Any

from app.core.auth import AuthenticatedUser
from app.core.errors import ValidationFailedError
from app.services.activity import record_activity
from app.services.supabase_rest import DatabaseClient


async def execute_approved_action(
    db: DatabaseClient,
    user: AuthenticatedUser,
    approval: dict[str, Any],
) -> dict[str, Any]:
    """Menjalankan tool yang sudah disetujui pengguna secara eksplisit."""
    tool_name = str(approval.get("tool_name") or "")
    payload = approval.get("payload")
    if not isinstance(payload, dict):
        payload = {}

    if tool_name == "create_task":
        title = str(payload.get("title") or "").strip()
        if not title:
            raise ValidationFailedError("Payload tugas tidak memiliki judul yang valid.")
        created = await db.insert(
            "tasks",
            user,
            {
                "user_id": str(user.id),
                "title": title[:200],
                "description": payload.get("description"),
                "course": payload.get("course"),
                "due_at": payload.get("due_at"),
                "priority": payload.get("priority", "medium"),
                "status": "todo",
                "source": "agent",
            },
        )
        await record_activity(
            db,
            user,
            category="task",
            action="agent_created",
            entity_id=created["id"],
            summary=f"Agent membuat tugas '{created['title']}' setelah disetujui.",
        )
        return {"created_task": created}

    if tool_name == "delete_task":
        task_id = str(payload.get("task_id") or "").strip()
        if not task_id:
            raise ValidationFailedError("Payload hapus tugas membutuhkan task_id.")
        deleted = await db.delete(
            "tasks",
            user,
            filters={"id": f"eq.{task_id}", "user_id": f"eq.{user.id}"},
        )
        if not deleted:
            raise ValidationFailedError("Tugas yang akan dihapus tidak ditemukan.")
        await record_activity(
            db,
            user,
            category="task",
            action="agent_deleted",
            entity_id=task_id,
            summary=f"Agent menghapus tugas '{deleted[0].get('title', task_id)}' setelah disetujui.",
        )
        return {"deleted_task": deleted[0]}

    if tool_name == "create_calendar_event":
        title = str(payload.get("title") or "").strip()
        if not title:
            raise ValidationFailedError("Payload agenda kalender membutuhkan judul.")
        now = datetime.now(timezone.utc)
        starts_at = payload.get("starts_at") or (now + timedelta(hours=1)).isoformat()
        ends_at = payload.get("ends_at") or (now + timedelta(hours=2)).isoformat()
        created = await db.insert(
            "calendar_events",
            user,
            {
                "user_id": str(user.id),
                "title": title[:200],
                "description": payload.get("description"),
                "starts_at": starts_at,
                "ends_at": ends_at,
                "all_day": bool(payload.get("all_day", False)),
                "location": payload.get("location"),
                "source": "agent",
            },
        )
        await record_activity(
            db,
            user,
            category="calendar",
            action="agent_created",
            entity_id=created["id"],
            summary=f"Agent menambahkan agenda '{created['title']}' setelah disetujui.",
        )
        return {"created_event": created}

    raise ValidationFailedError(f"Tool '{tool_name}' tidak dikenali atau belum didukung.")
