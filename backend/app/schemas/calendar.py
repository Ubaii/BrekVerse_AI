from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator

EventSource = Literal["local", "google_calendar", "task", "agent"]


class CalendarEventCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    starts_at: datetime
    ends_at: datetime
    all_day: bool = False
    location: str | None = Field(default=None, max_length=200)
    source: EventSource = "local"
    task_id: UUID | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Judul agenda tidak boleh kosong.")
        return cleaned

    @model_validator(mode="after")
    def validate_range(self) -> "CalendarEventCreate":
        if self.ends_at < self.starts_at:
            raise ValueError("Waktu selesai tidak boleh lebih awal dari waktu mulai.")
        return self


class CalendarEventUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    all_day: bool | None = None
    location: str | None = Field(default=None, max_length=200)
    task_id: UUID | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Judul agenda tidak boleh kosong.")
        return cleaned


class CalendarEventOut(BaseModel):
    id: UUID
    user_id: UUID
    title: str
    description: str | None = None
    starts_at: datetime
    ends_at: datetime
    all_day: bool
    location: str | None = None
    source: EventSource
    external_event_id: str | None = None
    task_id: UUID | None = None
    created_at: datetime
    updated_at: datetime
