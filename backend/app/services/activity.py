from typing import Any
from uuid import UUID

from app.core.auth import AuthenticatedUser
from app.services.supabase_rest import DatabaseClient


async def record_activity(
    db: DatabaseClient,
    user: AuthenticatedUser,
    *,
    category: str,
    action: str,
    summary: str,
    entity_id: UUID | str | None = None,
) -> dict[str, Any]:
    """Mencatat aktivitas pengguna ke tabel activity_logs."""
    payload: dict[str, Any] = {
        "user_id": str(user.id),
        "category": category,
        "action": action,
        "summary": summary,
    }
    if entity_id is not None:
        payload["entity_id"] = str(entity_id)
    return await db.insert("activity_logs", user, payload)
