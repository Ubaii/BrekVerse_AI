from datetime import datetime, timedelta, timezone

from tests.conftest import USER_A, InMemorySupabaseClient, build_test_client


def test_dashboard_summary_aggregates_real_user_data(
    fake_db: InMemorySupabaseClient,
) -> None:
    client, _, _ = build_test_client(user_id=USER_A, db=fake_db)

    now = datetime.now(timezone.utc)
    due_soon = (now + timedelta(days=2)).isoformat()

    t1 = client.post(
        "/api/v1/tasks",
        json={"title": "Tugas Mendesak", "priority": "high", "due_at": due_soon},
    ).json()
    t2 = client.post(
        "/api/v1/tasks",
        json={"title": "Tugas Selesai", "priority": "low", "status": "done"},
    ).json()
    assert t1["id"] != t2["id"]

    client.post(
        "/api/v1/documents/upload",
        files={"file": ("materi.txt", b"Ringkasan bab 1.", "text/plain")},
    )

    conv = client.post("/api/v1/conversations", json={"title": "Chat"}).json()
    client.post(
        f"/api/v1/conversations/{conv['id']}/messages",
        json={"content": "Buat tugas: Kirim draft laporan"},
    )

    summary_res = client.get("/api/v1/dashboard/summary")
    assert summary_res.status_code == 200
    summary = summary_res.json()

    assert summary["total_tasks"] == 2
    assert summary["active_tasks"] == 1
    assert summary["completed_tasks"] == 1
    assert summary["due_in_7_days"] == 1
    assert summary["documents_processed"] == 1
    assert summary["pending_approvals"] == 1
    assert summary["streak_days"] == 1
    assert summary["priority_breakdown"] == {"low": 1, "medium": 0, "high": 1}
    assert summary["status_breakdown"] == {"todo": 1, "in_progress": 0, "done": 1}
    assert len(summary["last_7_days"]) == 7
    assert summary["last_7_days"][-1]["completed_count"] == 1
    assert len(summary["recent_activities"]) > 0
