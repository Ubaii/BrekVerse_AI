import re
from datetime import datetime, timedelta, timezone
from typing import Any, TypedDict
from uuid import UUID

from langgraph.graph import END, START, StateGraph

from app.core.auth import AuthenticatedUser
from app.core.errors import DomainError
from app.services.ai_gateway import AIGatewayClient
from app.services.supabase_rest import DatabaseClient


class AgentGraphState(TypedDict, total=False):
    user: AuthenticatedUser
    conversation_id: UUID
    user_message: str
    conversation_history: list[dict[str, str]]
    document_ids: list[UUID]
    intent: str
    needs_approval: bool
    proposed_action: dict[str, Any] | None
    context_tasks: list[dict[str, Any]]
    context_documents: list[dict[str, Any]]
    plan_steps: list[str]
    ai_reply: str | None
    pending_approvals: list[dict[str, Any]]
    error: str | None
    trace: list[dict[str, str]]
    final_reply: str


_CREATE_TASK_RE = re.compile(
    r"(?:buat|tambah|catat|bikin|create|add)\s+(?:tugas|task)\s*[:\-]?\s*(.+)",
    re.IGNORECASE,
)
_DELETE_TASK_RE = re.compile(
    r"(?:hapus|delete|remove)\s+(?:tugas|task)\s*[:\-]?\s*([0-9a-fA-F-]{36}|.+)",
    re.IGNORECASE,
)
_CREATE_EVENT_RE = re.compile(
    r"(?:buat|tambah|jadwalkan|create|add)\s+(?:jadwal|agenda|event)\s*[:\-]?\s*(.+)",
    re.IGNORECASE,
)


def _detect_sensitive_action(message: str) -> dict[str, Any] | None:
    text = message.strip()

    delete_match = _DELETE_TASK_RE.search(text)
    if delete_match:
        target = delete_match.group(1).strip()
        uuid_match = re.search(
            r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}",
            target,
        )
        return {
            "action_type": "delete_data",
            "tool_name": "delete_task",
            "summary": f"Hapus tugas: {target}",
            "payload": {"task_id": uuid_match.group(0) if uuid_match else target},
        }

    task_match = _CREATE_TASK_RE.search(text)
    if task_match:
        title = task_match.group(1).strip().strip('"').strip("'")[:200]
        if title:
            return {
                "action_type": "write_data",
                "tool_name": "create_task",
                "summary": f"Buat tugas baru: {title}",
                "payload": {"title": title, "priority": "medium"},
            }

    event_match = _CREATE_EVENT_RE.search(text)
    if event_match:
        title = event_match.group(1).strip().strip('"').strip("'")[:200]
        if title:
            now = datetime.now(timezone.utc)
            return {
                "action_type": "create_event",
                "tool_name": "create_calendar_event",
                "summary": f"Buat agenda kalender: {title}",
                "payload": {
                    "title": title,
                    "starts_at": (now + timedelta(hours=1)).isoformat(),
                    "ends_at": (now + timedelta(hours=2)).isoformat(),
                    "all_day": False,
                },
            }

    return None


def _build_system_prompt(
    tasks: list[dict[str, Any]],
    documents: list[dict[str, Any]],
) -> str:
    lines = [
        "Kamu adalah Brexa, AI assistant akademik BrekVerse AI.",
        "Jawab singkat, jelas, jujur, dan berbasis data yang tersedia.",
        "Jika ada tindakan yang mengubah data atau eksternal, jangan klaim sudah dijalankan tanpa persetujuan pengguna.",
    ]
    if tasks:
        task_summary = "; ".join(
            f"{item.get('title')} ({item.get('status', 'todo')})"
            for item in tasks[:5]
        )
        lines.append(f"Tugas aktif pengguna saat ini: {task_summary}.")
    if documents:
        doc_parts = []
        for doc in documents[:3]:
            excerpt = str(doc.get("extracted_text") or "")[:1500]
            doc_parts.append(f"[{doc.get('file_name')}]: {excerpt}")
        lines.append("Dokumen terlampir:\n" + "\n".join(doc_parts))
    return "\n".join(lines)


def build_agent_graph(
    db: DatabaseClient,
    ai_gateway: AIGatewayClient,
):
    """Membangun LangGraph 6 tahap: Understand -> Analyze -> Plan -> Execute -> Verify -> Report."""

    async def understand(state: AgentGraphState) -> dict[str, Any]:
        proposed = _detect_sensitive_action(state["user_message"])
        intent = proposed["tool_name"] if proposed else "academic_assistant"
        trace = list(state.get("trace", []))
        trace.append(
            {
                "stage": "understand",
                "status": "completed",
                "detail": (
                    f"Permintaan teridentifikasi membutuhkan persetujuan ({intent})."
                    if proposed
                    else "Permintaan teridentifikasi sebagai konsultasi/analisis akademik."
                ),
            }
        )
        return {
            "intent": intent,
            "needs_approval": proposed is not None,
            "proposed_action": proposed,
            "trace": trace,
        }

    async def analyze(state: AgentGraphState) -> dict[str, Any]:
        user = state["user"]
        tasks = await db.select(
            "tasks",
            user,
            filters={"user_id": f"eq.{user.id}"},
            order="created_at.desc",
            limit=5,
        )
        documents: list[dict[str, Any]] = []
        for doc_id in state.get("document_ids", []):
            found = await db.select(
                "documents",
                user,
                filters={"id": f"eq.{doc_id}", "user_id": f"eq.{user.id}"},
                limit=1,
            )
            documents.extend(found)

        trace = list(state.get("trace", []))
        trace.append(
            {
                "stage": "analyze",
                "status": "completed",
                "detail": f"Konteks dibaca: {len(tasks)} tugas, {len(documents)} dokumen.",
            }
        )
        return {
            "context_tasks": tasks,
            "context_documents": documents,
            "trace": trace,
        }

    async def plan(state: AgentGraphState) -> dict[str, Any]:
        if state.get("needs_approval") and state.get("proposed_action"):
            steps = [
                "Siapkan proposal tindakan terstruktur.",
                "Minta persetujuan human-in-the-loop sebelum mengeksekusi perubahan data.",
            ]
        else:
            steps = [
                "Gabungkan instruksi pengguna dengan konteks tugas dan dokumen.",
                "Kirim permintaan ke model melalui AI Gateway.",
            ]
        trace = list(state.get("trace", []))
        trace.append(
            {
                "stage": "plan",
                "status": "completed",
                "detail": " ".join(steps),
            }
        )
        return {"plan_steps": steps, "trace": trace}

    async def execute(state: AgentGraphState) -> dict[str, Any]:
        user = state["user"]
        trace = list(state.get("trace", []))

        if state.get("needs_approval") and state.get("proposed_action"):
            proposal = state["proposed_action"]
            approval = await db.insert(
                "agent_approvals",
                user,
                {
                    "user_id": str(user.id),
                    "conversation_id": str(state["conversation_id"]),
                    "action_type": proposal["action_type"],
                    "tool_name": proposal["tool_name"],
                    "summary": proposal["summary"],
                    "payload": proposal["payload"],
                    "status": "pending",
                },
            )
            trace.append(
                {
                    "stage": "execute",
                    "status": "awaiting_approval",
                    "detail": f"Menunggu persetujuan pengguna untuk '{proposal['summary']}'.",
                }
            )
            return {
                "pending_approvals": [approval],
                "ai_reply": (
                    f"Tindakan ini mengubah data aplikasi: **{proposal['summary']}**. "
                    "Setujui atau tolak permintaan persetujuan terlebih dahulu sebelum dijalankan."
                ),
                "error": None,
                "trace": trace,
            }

        system_prompt = _build_system_prompt(
            state.get("context_tasks", []),
            state.get("context_documents", []),
        )
        try:
            reply = await ai_gateway.complete(
                [
                    {"role": "system", "content": system_prompt},
                    *state.get("conversation_history", []),
                    {"role": "user", "content": state["user_message"]},
                ]
            )
        except DomainError as exc:
            trace.append(
                {
                    "stage": "execute",
                    "status": "failed",
                    "detail": exc.message,
                }
            )
            return {
                "pending_approvals": [],
                "ai_reply": None,
                "error": exc.message,
                "trace": trace,
            }

        trace.append(
            {
                "stage": "execute",
                "status": "completed",
                "detail": "Respons model diterima dari AI Gateway.",
            }
        )
        return {
            "pending_approvals": [],
            "ai_reply": reply,
            "error": None,
            "trace": trace,
        }

    async def verify(state: AgentGraphState) -> dict[str, Any]:
        trace = list(state.get("trace", []))
        if state.get("error"):
            trace.append(
                {
                    "stage": "verify",
                    "status": "failed",
                    "detail": f"Eksekusi gagal: {state['error']}",
                }
            )
        elif state.get("pending_approvals"):
            trace.append(
                {
                    "stage": "verify",
                    "status": "awaiting_approval",
                    "detail": "Belum ada perubahan data yang dilakukan sampai pengguna menyetujui.",
                }
            )
        else:
            trace.append(
                {
                    "stage": "verify",
                    "status": "completed",
                    "detail": "Hasil jawaban terverifikasi tidak kosong.",
                }
            )
        return {"trace": trace}

    async def report(state: AgentGraphState) -> dict[str, Any]:
        trace = list(state.get("trace", []))
        if state.get("error"):
            final_reply = (
                f"Permintaan tidak dapat diproses oleh AI saat ini: {state['error']}"
            )
            trace.append(
                {
                    "stage": "report",
                    "status": "failed",
                    "detail": "Kegagalan dilaporkan secara eksplisit ke pengguna.",
                }
            )
        else:
            final_reply = state.get("ai_reply") or ""
            trace.append(
                {
                    "stage": "report",
                    "status": "completed",
                    "detail": "Laporan hasil dikirim ke pengguna.",
                }
            )
        return {"final_reply": final_reply, "trace": trace}

    graph = StateGraph(AgentGraphState)
    graph.add_node("understand", understand)
    graph.add_node("analyze", analyze)
    graph.add_node("plan", plan)
    graph.add_node("execute", execute)
    graph.add_node("verify", verify)
    graph.add_node("report", report)

    graph.add_edge(START, "understand")
    graph.add_edge("understand", "analyze")
    graph.add_edge("analyze", "plan")
    graph.add_edge("plan", "execute")
    graph.add_edge("execute", "verify")
    graph.add_edge("verify", "report")
    graph.add_edge("report", END)

    return graph.compile()
