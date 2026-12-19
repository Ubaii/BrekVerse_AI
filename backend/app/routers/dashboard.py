from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends

from app.core.auth import AuthenticatedUser, get_current_user
from app.schemas.dashboard import DashboardSummaryOut
from app.services.supabase_rest import DatabaseClient, get_db_client

router = APIRouter(prefix="/api/v1/dashboard", tags=["dashboard"])


def _parse_dt(value: Any) -> datetime | None:
    if not value:
        return None
    if isinstance(value, datetime):
        return value
    return datetime.fromisoformat(str(value).replace("Z", "+00:00"))


@router.get("/summary", response_model=DashboardSummaryOut)
async def get_dashboard_summary(
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> DashboardSummaryOut:
    now = datetime.now(timezone.utc)
    today = now.date()
    in_7_days = now + timedelta(days=7)

    tasks = await db.select(
        "tasks",
        user,
        filters={"user_id": f"eq.{user.id}"},
    )
    documents = await db.select(
        "documents",
        user,
        filters={"user_id": f"eq.{user.id}"},
    )
    approvals = await db.select(
        "agent_approvals",
        user,
        filters={"user_id": f"eq.{user.id}", "status": "eq.pending"},
    )
    activities = await db.select(
        "activity_logs",
        user,
        filters={"user_id": f"eq.{user.id}"},
        order="created_at.desc",
        limit=10,
    )

    priority_counts: dict[str, int] = {"low": 0, "medium": 0, "high": 0}
    status_counts: dict[str, int] = {"todo": 0, "in_progress": 0, "done": 0}
    completion_days: Counter[str] = Counter()
    due_in_7_days = 0

    for task in tasks:
        priority = str(task.get("priority") or "medium")
        task_status = str(task.get("status") or "todo")
        if priority in priority_counts:
            priority_counts[priority] += 1
        if task_status in status_counts:
            status_counts[task_status] += 1

        if task_status != "done":
            due_dt = _parse_dt(task.get("due_at"))
            if due_dt is not None and now <= due_dt <= in_7_days:
                due_in_7_days += 1

        if task_status == "done":
            completed_dt = _parse_dt(task.get("completed_at"))
            if completed_dt is not None:
                completion_days[completed_dt.astimezone(timezone.utc).date().isoformat()] += 1

    last_7_days = []
    for offset in range(6, -1, -1):
        day = today - timedelta(days=offset)
        iso = day.isoformat()
        last_7_days.append(
            {"date": iso, "completed_count": completion_days.get(iso, 0)},
        )

    streak = 0
    cursor = today
    while completion_days.get(cursor.isoformat(), 0) > 0:
        streak += 1
        cursor -= timedelta(days=1)

    documents_processed = sum(
        1 for doc in documents if doc.get("status") == "ready"
    )

    return DashboardSummaryOut(
        active_tasks=status_counts["todo"] + status_counts["in_progress"],
        due_in_7_days=due_in_7_days,
        completed_tasks=status_counts["done"],
        total_tasks=len(tasks),
        documents_processed=documents_processed,
        pending_approvals=len(approvals),
        streak_days=streak,
        priority_breakdown=priority_counts,
        status_breakdown=status_counts,
        last_7_days=last_7_days,
        recent_activities=activities,
        generated_at=now,
    )
