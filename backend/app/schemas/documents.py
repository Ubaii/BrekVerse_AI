from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel

DocumentStatus = Literal["uploaded", "processing", "ready", "failed"]


class DocumentOut(BaseModel):
    id: UUID
    user_id: UUID
    conversation_id: UUID | None = None
    file_name: str
    mime_type: str
    size_bytes: int
    storage_path: str
    status: DocumentStatus
    extracted_text: str | None = None
    summary: str | None = None
    error_message: str | None = None
    created_at: datetime
    updated_at: datetime
