from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.schemas.approvals import ApprovalOut

MessageRole = Literal["user", "assistant", "system", "tool"]


class ConversationCreate(BaseModel):
    title: str = Field(default="Chat baru", min_length=1, max_length=120)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Judul percakapan tidak boleh kosong.")
        return cleaned


class ConversationOut(BaseModel):
    id: UUID
    user_id: UUID
    title: str
    created_at: datetime
    updated_at: datetime


class MessageOut(BaseModel):
    id: UUID
    conversation_id: UUID
    user_id: UUID
    role: MessageRole
    content: str
    metadata: dict[str, Any]
    created_at: datetime


class AgentStepTrace(BaseModel):
    stage: Literal["understand", "analyze", "plan", "execute", "verify", "report"]
    status: Literal["completed", "awaiting_approval", "failed", "skipped"]
    detail: str


class ChatMessageRequest(BaseModel):
    content: str = Field(min_length=1, max_length=10000)
    document_ids: list[UUID] = Field(default_factory=list, max_length=5)
    provider: Literal["openrouter", "ninerouter"] | None = None

    @field_validator("content")
    @classmethod
    def validate_content(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Pesan tidak boleh kosong.")
        return cleaned


class ChatTurnOut(BaseModel):
    user_message: MessageOut
    assistant_message: MessageOut
    trace: list[AgentStepTrace]
    pending_approvals: list[ApprovalOut]
    error: str | None = None
