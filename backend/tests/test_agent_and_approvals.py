from tests.conftest import (
    USER_A,
    FakeAIGateway,
    InMemorySupabaseClient,
    build_test_client,
)
from app.agents.graph import _build_system_prompt

EXPECTED_STAGES = [
    "understand",
    "analyze",
    "plan",
    "execute",
    "verify",
    "report",
]


def test_brexa_system_prompt_includes_academic_guidance() -> None:
    prompt = _build_system_prompt(
        [{"title": "Tugas AI", "status": "todo"}],
        [{"file_name": "materi.pdf", "extracted_text": "Machine learning adalah..."}],
    )

    assert "# IDENTITAS" in prompt
    assert "# URUTAN PRIORITAS" in prompt
    assert "# MENENTUKAN MODE BANTUAN" in prompt
    assert "# PERENCANAAN DAN TINDAKAN" in prompt
    assert "Tugas aktif pengguna saat ini: Tugas AI (todo)." in prompt
    assert "[materi.pdf]: Machine learning adalah..." in prompt


def test_agent_normal_chat_runs_6_stages(fake_db: InMemorySupabaseClient) -> None:
    gateway = FakeAIGateway(reply="Prioritaskan tugas Algoritma minggu ini.")
    client, _, _ = build_test_client(
        user_id=USER_A,
        db=fake_db,
        ai_gateway=gateway,
    )

    conv = client.post("/api/v1/conversations", json={"title": "Rencana Belajar"}).json()
    res = client.post(
        f"/api/v1/conversations/{conv['id']}/messages",
        json={"content": "Bantu susun rencana belajar minggu ini"},
    )
    assert res.status_code == 201
    body = res.json()
    assert body["error"] is None
    assert body["pending_approvals"] == []
    assert body["assistant_message"]["content"] == "Prioritaskan tugas Algoritma minggu ini."
    assert [step["stage"] for step in body["trace"]] == EXPECTED_STAGES
    assert all(step["status"] == "completed" for step in body["trace"])
    assert len(gateway.calls) == 1


def test_agent_preserves_recent_conversation_context(
    fake_db: InMemorySupabaseClient,
) -> None:
    gateway = FakeAIGateway(reply="Saya ingat konteks sebelumnya.")
    client, _, _ = build_test_client(
        user_id=USER_A,
        db=fake_db,
        ai_gateway=gateway,
    )
    conv = client.post("/api/v1/conversations", json={"title": "Konteks"}).json()

    client.post(
        f"/api/v1/conversations/{conv['id']}/messages",
        json={"content": "Saya sedang belajar LangGraph"},
    )
    client.post(
        f"/api/v1/conversations/{conv['id']}/messages",
        json={"content": "Apa yang sedang saya pelajari?"},
    )

    assert gateway.calls[1][1:] == [
        {"role": "user", "content": "Saya sedang belajar LangGraph"},
        {"role": "assistant", "content": "Saya ingat konteks sebelumnya."},
        {"role": "user", "content": "Apa yang sedang saya pelajari?"},
    ]


def test_agent_reports_gateway_failure_honestly(
    fake_db: InMemorySupabaseClient,
) -> None:
    gateway = FakeAIGateway(mode="unconfigured")
    client, _, _ = build_test_client(
        user_id=USER_A,
        db=fake_db,
        ai_gateway=gateway,
    )

    conv = client.post("/api/v1/conversations", json={"title": "Uji Gagal"}).json()
    res = client.post(
        f"/api/v1/conversations/{conv['id']}/messages",
        json={"content": "Jelaskan materi sistem operasi"},
    )
    assert res.status_code == 201
    body = res.json()
    assert body["error"] is not None
    assert "OpenRouter" in body["error"]
    assert "tidak dapat diproses" in body["assistant_message"]["content"].lower()
    assert [step["stage"] for step in body["trace"]] == EXPECTED_STAGES
    assert body["trace"][3]["status"] == "failed"


def test_agent_sensitive_action_requires_human_approval(
    fake_db: InMemorySupabaseClient,
) -> None:
    client, _, _ = build_test_client(user_id=USER_A, db=fake_db)

    conv = client.post("/api/v1/conversations", json={"title": "Aksi Sensitif"}).json()

    # 1. Permintaan sensitif -> membuat approval pending, belum mengubah tugas
    turn_1 = client.post(
        f"/api/v1/conversations/{conv['id']}/messages",
        json={"content": "Tolong buat tugas: Presentasi AI Jumat"},
    )
    assert turn_1.status_code == 201
    body_1 = turn_1.json()
    assert len(body_1["pending_approvals"]) == 1
    approval_1 = body_1["pending_approvals"][0]
    assert approval_1["status"] == "pending"
    assert client.get("/api/v1/tasks").json() == []

    # 2. Jika ditolak -> tidak mengubah data dan tidak bisa diputuskan dua kali
    reject_res = client.post(
        f"/api/v1/approvals/{approval_1['id']}/decision",
        json={"decision": "reject"},
    )
    assert reject_res.status_code == 200
    assert reject_res.json()["status"] == "rejected"
    assert client.get("/api/v1/tasks").json() == []
    assert (
        client.post(
            f"/api/v1/approvals/{approval_1['id']}/decision",
            json={"decision": "approve"},
        ).status_code
        == 409
    )

    # 3. Permintaan kedua yang disetujui -> mengeksekusi create_task & status jadi executed
    turn_2 = client.post(
        f"/api/v1/conversations/{conv['id']}/messages",
        json={"content": "Buat tugas: Review Paper LangGraph"},
    )
    approval_2 = turn_2.json()["pending_approvals"][0]

    approve_res = client.post(
        f"/api/v1/approvals/{approval_2['id']}/decision",
        json={"decision": "approve"},
    )
    assert approve_res.status_code == 200
    assert approve_res.json()["status"] == "executed"

    tasks = client.get("/api/v1/tasks").json()
    assert len(tasks) == 1
    assert tasks[0]["title"] == "Review Paper LangGraph"
    assert tasks[0]["source"] == "agent"

    # Keputusan ulang pada approval yang sudah dieksekusi harus ditolak (409)
    assert (
        client.post(
            f"/api/v1/approvals/{approval_2['id']}/decision",
            json={"decision": "approve"},
        ).status_code
        == 409
    )
