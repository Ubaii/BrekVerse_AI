from typing import Any
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, File, Form, UploadFile, status

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.config import Settings, get_settings
from app.core.errors import NotFoundError
from app.schemas.documents import DocumentOut
from app.services.activity import record_activity
from app.services.document_parser import extract_document_text
from app.services.supabase_rest import DatabaseClient, get_db_client

router = APIRouter(prefix="/api/v1/documents", tags=["documents"])


@router.get("", response_model=list[DocumentOut])
async def list_documents(
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> list[dict[str, Any]]:
    return await db.select(
        "documents",
        user,
        filters={"user_id": f"eq.{user.id}"},
        order="created_at.desc",
    )


@router.post(
    "/upload",
    response_model=DocumentOut,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    file: UploadFile = File(...),
    conversation_id: UUID | None = Form(default=None),
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    raw_bytes = await file.read(settings.max_upload_bytes + 1)
    parsed = extract_document_text(
        file_name=file.filename,
        content=raw_bytes,
        max_bytes=settings.max_upload_bytes,
        declared_mime=file.content_type,
    )

    storage_path = f"{user.id}/{uuid4()}-{parsed.file_name}"
    await db.upload_storage_object(
        settings.supabase_storage_bucket,
        storage_path,
        raw_bytes,
        parsed.mime_type,
        user,
    )

    summary = parsed.extracted_text[:280].strip() or None
    created = await db.insert(
        "documents",
        user,
        {
            "user_id": str(user.id),
            "conversation_id": str(conversation_id) if conversation_id else None,
            "file_name": parsed.file_name,
            "mime_type": parsed.mime_type,
            "size_bytes": parsed.size_bytes,
            "storage_path": storage_path,
            "status": "ready",
            "extracted_text": parsed.extracted_text,
            "summary": summary,
        },
    )
    await record_activity(
        db,
        user,
        category="document",
        action="uploaded",
        entity_id=created["id"],
        summary=f"Mengunggah dan mengekstrak dokumen '{parsed.file_name}'.",
    )
    return created


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
    settings: Settings = Depends(get_settings),
) -> None:
    deleted = await db.delete(
        "documents",
        user,
        filters={"id": f"eq.{document_id}", "user_id": f"eq.{user.id}"},
    )
    if not deleted:
        raise NotFoundError("Dokumen tidak ditemukan.")
    storage_path = deleted[0].get("storage_path")
    if isinstance(storage_path, str) and storage_path:
        await db.delete_storage_object(
            settings.supabase_storage_bucket,
            storage_path,
            user,
        )
    await record_activity(
        db,
        user,
        category="document",
        action="deleted",
        entity_id=document_id,
        summary=f"Menghapus dokumen '{deleted[0].get('file_name', document_id)}'.",
    )
