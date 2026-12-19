from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, status

from app.agents.graph import build_agent_graph
from app.core.auth import AuthenticatedUser, get_current_user
from app.core.config import Settings, get_settings
from app.core.errors import NotFoundError
from app.schemas.chat import (
    ChatMessageRequest,
    ChatTurnOut,
    ConversationCreate,
    ConversationOut,
    MessageOut,
)
from app.services.activity import record_activity
from app.services.ai_gateway import (
    AIGatewayClient,
    create_ai_gateway,
    get_ai_gateway,
)
from app.services.supabase_rest import DatabaseClient, get_db_client

router = APIRouter(prefix="/api/v1/conversations", tags=["chat"])


async def _ensure_conversation_owned(
    db: DatabaseClient,
    user: AuthenticatedUser,
    conversation_id: UUID,
) -> dict[str, Any]:
    rows = await db.select(
        "conversations",
        user,
        filters={"id": f"eq.{conversation_id}", "user_id": f"eq.{user.id}"},
        limit=1,
    )
    if not rows:
        raise NotFoundError("Percakapan tidak ditemukan.")
    return rows[0]


@router.get("", response_model=list[ConversationOut])
async def list_conversations(
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> list[dict[str, Any]]:
    return await db.select(
        "conversations",
        user,
        filters={"user_id": f"eq.{user.id}"},
        order="updated_at.desc",
    )


@router.post("", response_model=ConversationOut, status_code=status.HTTP_201_CREATED)
async def create_conversation(
    body: ConversationCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> dict[str, Any]:
    created = await db.insert(
        "conversations",
        user,
        {"user_id": str(user.id), "title": body.title},
    )
    await record_activity(
        db,
        user,
        category="chat",
        action="created",
        entity_id=created["id"],
        summary=f"Memulai percakapan '{created['title']}'.",
    )
    return created


@router.get("/{conversation_id}/messages", response_model=list[MessageOut])
async def list_messages(
    conversation_id: UUID,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> list[dict[str, Any]]:
    await _ensure_conversation_owned(db, user, conversation_id)
    return await db.select(
        "messages",
        user,
        filters={
            "conversation_id": f"eq.{conversation_id}",
            "user_id": f"eq.{user.id}",
        },
        order="created_at.asc",
    )


@router.post(
    "/{conversation_id}/messages",
    response_model=ChatTurnOut,
    status_code=status.HTTP_201_CREATED,
)
async def send_message(
    conversation_id: UUID,
    body: ChatMessageRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
    ai_gateway: AIGatewayClient = Depends(get_ai_gateway),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    await _ensure_conversation_owned(db, user, conversation_id)

    conversation_history = await db.select(
        "messages",
        user,
        filters={
            "conversation_id": f"eq.{conversation_id}",
            "user_id": f"eq.{user.id}",
        },
        order="created_at.desc",
        limit=20,
    )
    conversation_history.reverse()

    user_msg = await db.insert(
        "messages",
        user,
        {
            "conversation_id": str(conversation_id),
            "user_id": str(user.id),
            "role": "user",
            "content": body.content,
            "metadata": {"document_ids": [str(doc_id) for doc_id in body.document_ids]},
        },
    )

    selected_gateway = (
        create_ai_gateway(settings, body.provider)
        if body.provider is not None
        else ai_gateway
    )
    graph = build_agent_graph(db, selected_gateway)
    result = await graph.ainvoke(
        {
            "user": user,
            "conversation_id": conversation_id,
            "user_message": body.content,
            "conversation_history": [
                {"role": item["role"], "content": item["content"]}
                for item in conversation_history
                if item.get("role") in ("user", "assistant")
                and isinstance(item.get("content"), str)
            ],
            "document_ids": body.document_ids,
            "trace": [],
        }
    )

    trace = result.get("trace", [])
    pending_approvals = result.get("pending_approvals", [])
    error_text = result.get("error")
    assistant_content = result.get("final_reply") or ""

    assistant_msg = await db.insert(
        "messages",
        user,
        {
            "conversation_id": str(conversation_id),
            "user_id": str(user.id),
            "role": "assistant",
            "content": assistant_content,
            "metadata": {
                "trace": trace,
                "error": error_text,
                "pending_approval_ids": [item["id"] for item in pending_approvals],
            },
        },
    )

    await record_activity(
        db,
        user,
        category="agent",
        action="completed_turn" if not error_text else "failed_turn",
        entity_id=conversation_id,
        summary=(
            "Agent menyiapkan permintaan persetujuan."
            if pending_approvals
            else "Agent memproses pesan chat."
            if not error_text
            else f"Agent gagal memproses pesan: {error_text}"
        ),
    )

    return {
        "user_message": user_msg,
        "assistant_message": assistant_msg,
        "trace": trace,
        "pending_approvals": pending_approvals,
        "error": error_text,
    }
