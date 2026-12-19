from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class ActivityLogOut(BaseModel):
    id: UUID
    user_id: UUID
    category: str
    action: str
    entity_id: UUID | None = None
    summary: str
    created_at: datetime


class DailyCompletionOut(BaseModel):
    date: str
    completed_count: int


class DashboardSummaryOut(BaseModel):
    active_tasks: int
    due_in_7_days: int
    completed_tasks: int
    total_tasks: int
    documents_processed: int
    pending_approvals: int
    streak_days: int
    priority_breakdown: dict[str, int]
    status_breakdown: dict[str, int]
    last_7_days: list[DailyCompletionOut]
    recent_activities: list[ActivityLogOut]
    generated_at: datetime
