from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel

ApprovalStatus = Literal[
    "pending",
    "approved",
    "rejected",
    "executed",
    "failed",
    "expired",
]


class ApprovalOut(BaseModel):
    id: UUID
    user_id: UUID
    conversation_id: UUID | None = None
    action_type: str
    tool_name: str
    summary: str
    payload: dict[str, Any]
    status: ApprovalStatus
    result: dict[str, Any] | None = None
    error_message: str | None = None
    decided_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class ApprovalDecisionRequest(BaseModel):
    decision: Literal["approve", "reject"]
