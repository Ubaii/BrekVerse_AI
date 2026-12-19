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
    user: AuthenticatedUser = Depends(get_current_user),
    db: DatabaseClient = Depends(get_db_client),
) -> list[dict[str, Any]]:
    filters: dict[str, str] = {"user_id": f"eq.{user.id}"}
    if status_filter is not None:
        filters["status"] = f"eq.{status_filter}"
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

    approval = rows[0]
    if approval.get("status") != "pending":
        raise ConflictError(
            "Permintaan persetujuan ini sudah diputuskan sebelumnya.",
        )

    decided_at = datetime.now(timezone.utc).isoformat()
    if body.decision == "reject":
        updated = await db.update(
            "agent_approvals",
            user,
            filters={"id": f"eq.{approval_id}", "user_id": f"eq.{user.id}"},
            payload={
                "status": "rejected",
                "decided_at": decided_at,
            },
        )
        await record_activity(
            db,
            user,
            category="agent",
            action="approval_rejected",
            entity_id=approval_id,
            summary=f"Menolak tindakan agent: {approval.get('summary')}.",
        )
        return updated[0]

    try:
        result = await execute_approved_action(db, user, approval)
    except DomainError as exc:
        await db.update(
            "agent_approvals",
            user,
            filters={"id": f"eq.{approval_id}", "user_id": f"eq.{user.id}"},
            payload={
                "status": "failed",
                "error_message": exc.message,
                "decided_at": decided_at,
            },
        )
        raise

    updated = await db.update(
        "agent_approvals",
        user,
        filters={"id": f"eq.{approval_id}", "user_id": f"eq.{user.id}"},
        payload={
            "status": "executed",
            "result": result,
            "decided_at": decided_at,
        },
    )
    return updated[0]
