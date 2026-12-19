from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

TaskPriority = Literal["low", "medium", "high"]
TaskStatus = Literal["todo", "in_progress", "done"]
TaskSource = Literal["manual", "document", "calendar", "agent"]


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    course: str | None = Field(default=None, max_length=120)
    due_at: datetime | None = None
    priority: TaskPriority = "medium"
    status: TaskStatus = "todo"
    source: TaskSource = "manual"

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Judul tugas tidak boleh kosong.")
        return cleaned


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    course: str | None = Field(default=None, max_length=120)
    due_at: datetime | None = None
    priority: TaskPriority | None = None
    status: TaskStatus | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Judul tugas tidak boleh kosong.")
        return cleaned


class TaskOut(BaseModel):
    id: UUID
    user_id: UUID
    title: str
    description: str | None = None
    course: str | None = None
    due_at: datetime | None = None
    priority: TaskPriority
    status: TaskStatus
    source: TaskSource
    completed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
