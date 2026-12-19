from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.core.auth import AuthenticatedUser, get_current_user
from app.core.errors import ConflictError, DomainError, NotFoundError
from app.schemas.approvals import (
    ApprovalDecisionRequest,
    ApprovalOut,
    ApprovalStatus,
)
from app.services.activity import record_activity
from app.services.approval_executor import execute_approved_action
from app.services.supabase_rest import DatabaseClient, get_db_client

router = APIRouter(prefix="/api/v1/approvals", tags=["approvals"])


@router.get("", response_model=list[ApprovalOut])
async def list_approvals(
    status_filter: ApprovalStatus | None = Query(default=None, alias="status"),
    conversation_id: UUID | None = Query(default=None),
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> list[dict[str, Any]]:
    filters: dict[str, str] = {"user_id": f"eq.{user.id}"}
    if status_filter is not None:
        filters["status"] = f"eq.{status_filter}"
    if conversation_id is not None:
        filters["conversation_id"] = f"eq.{conversation_id}"
    return await db.select(
        "agent_approvals",
        user,
        filters=filters,
        order="created_at.desc",
    )


@router.post("/{approval_id}/decision", response_model=ApprovalOut)
async def decide_approval(
    approval_id: UUID,
    body: ApprovalDecisionRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> dict[str, Any]:
    rows = await db.select(
        "agent_approvals",
        user,
        filters={"id": f"eq.{approval_id}", "user_id": f"eq.{user.id}"},
        limit=1,
    )
    if not rows:
        raise NotFoundError("Permintaan persetujuan tidak ditemukan.")

    decided_at = datetime.now(timezone.utc).isoformat()
    if body.decision == "reject":
        updated = await db.update(
            "agent_approvals",
            user,
            filters={
                "id": f"eq.{approval_id}",
                "user_id": f"eq.{user.id}",
                "status": "eq.pending",
            },
            payload={
                "status": "rejected",
                "decided_at": decided_at,
            },
        )
        if not updated:
            raise ConflictError(
                "Permintaan persetujuan ini sudah diputuskan sebelumnya.",
            )
        await record_activity(
            db,
            user,
            category="agent",
            action="approval_rejected",
            entity_id=approval_id,
            summary=f"Menolak tindakan agent: {updated[0].get('summary')}.",
        )
        return updated[0]

    claimed = await db.update(
        "agent_approvals",
        user,
        filters={
            "id": f"eq.{approval_id}",
            "user_id": f"eq.{user.id}",
            "status": "eq.pending",
        },
        payload={
            "status": "approved",
            "decided_at": decided_at,
        },
    )
    if not claimed:
        raise ConflictError(
            "Permintaan persetujuan ini sudah diputuskan sebelumnya.",
        )

    try:
        result = await execute_approved_action(db, user, claimed[0])
    except DomainError as exc:
        await db.update(
            "agent_approvals",
            user,
            filters={
                "id": f"eq.{approval_id}",
                "user_id": f"eq.{user.id}",
                "status": "eq.approved",
            },
            payload={
                "status": "failed",
                "error_message": exc.message,
            },
        )
        raise

    updated = await db.update(
        "agent_approvals",
        user,
        filters={
            "id": f"eq.{approval_id}",
            "user_id": f"eq.{user.id}",
            "status": "eq.approved",
        },
        payload={
            "status": "executed",
            "result": result,
        },
    )
    if not updated:
        raise ConflictError(
            "Tindakan disetujui, tetapi status persetujuan tidak dapat diperbarui.",
        )
    return updated[0]
