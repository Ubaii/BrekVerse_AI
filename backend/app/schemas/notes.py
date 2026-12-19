from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class NoteCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(default="", max_length=50000)
    course: str | None = Field(default=None, max_length=120)
    tags: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Judul catatan tidak boleh kosong.")
        return cleaned

    @field_validator("tags")
    @classmethod
    def validate_tags(cls, values: list[str]) -> list[str]:
        return [tag.strip() for tag in values if tag.strip()]


class NoteUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    content: str | None = Field(default=None, max_length=50000)
    course: str | None = Field(default=None, max_length=120)
    tags: list[str] | None = Field(default=None, max_length=20)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Judul catatan tidak boleh kosong.")
        return cleaned

    @field_validator("tags")
    @classmethod
    def validate_tags(cls, values: list[str] | None) -> list[str] | None:
        if values is None:
            return None
        return [tag.strip() for tag in values if tag.strip()]


class NoteOut(BaseModel):
    id: UUID
    user_id: UUID
    title: str
    content: str
    course: str | None = None
    tags: list[str]
    created_at: datetime
    updated_at: datetime
