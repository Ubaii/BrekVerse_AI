from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

NotificationKind = Literal["task_due", "task_overdue", "event_reminder", "system"]


class NotificationOut(BaseModel):
    id: UUID
    user_id: UUID
    kind: NotificationKind
    title: str
    body: str
    entity_type: str | None = None
    entity_id: UUID | None = None
    due_at: datetime | None = None
    read_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class NotificationPreferencesIn(BaseModel):
    browser_enabled: bool = True
    in_app_enabled: bool = True
    reminder_minutes: int = Field(default=60, ge=5, le=10080)


class NotificationPreferencesOut(BaseModel):
    user_id: UUID
    browser_enabled: bool
    in_app_enabled: bool
    reminder_minutes: int
    updated_at: datetime | None = None


class NotificationSyncOut(BaseModel):
    notifications: list[NotificationOut]
    unread_count: int
    checked_at: datetime


class IntegrationStatusItem(BaseModel):
    id: str
    name: str
    available: bool
    connected: bool
    detail: str


class IntegrationsStatusOut(BaseModel):
    items: list[IntegrationStatusItem]


class IntegrationConnectOut(BaseModel):
    authorize_url: str
