from tests.conftest import USER_A, USER_B, InMemorySupabaseClient, build_test_client


def test_tasks_crud_and_completion_timestamp(fake_db: InMemorySupabaseClient) -> None:
    client, _, _ = build_test_client(user_id=USER_A, db=fake_db)

    create_res = client.post(
        "/api/v1/tasks",
        json={
            "title": "Kerjakan laporan Kalkulus",
            "course": "Matematika",
            "priority": "high",
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["title"] == "Kerjakan laporan Kalkulus"
    assert created["status"] == "todo"
    assert created["completed_at"] is None
    task_id = created["id"]

    list_res = client.get("/api/v1/tasks")
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    done_res = client.patch(f"/api/v1/tasks/{task_id}", json={"status": "done"})
    assert done_res.status_code == 200
    done_task = done_res.json()
    assert done_task["status"] == "done"
    assert done_task["completed_at"] is not None

    filtered = client.get("/api/v1/tasks?status=done")
    assert filtered.status_code == 200
    assert len(filtered.json()) == 1

    del_res = client.delete(f"/api/v1/tasks/{task_id}")
    assert del_res.status_code == 204
    assert client.get("/api/v1/tasks").json() == []


def test_tasks_validation_rejects_blank_title(fake_db: InMemorySupabaseClient) -> None:
    client, _, _ = build_test_client(user_id=USER_A, db=fake_db)
    res = client.post("/api/v1/tasks", json={"title": "   "})
    assert res.status_code == 422


def test_tasks_user_isolation(fake_db: InMemorySupabaseClient) -> None:
    client_a, _, _ = build_test_client(user_id=USER_A, db=fake_db)
    client_b, _, _ = build_test_client(user_id=USER_B, db=fake_db)

    created = client_a.post(
        "/api/v1/tasks",
        json={"title": "Tugas rahasia A"},
    ).json()
    task_id = created["id"]

    assert client_b.get("/api/v1/tasks").json() == []
    assert client_b.patch(f"/api/v1/tasks/{task_id}", json={"status": "done"}).status_code == 404
    assert client_b.delete(f"/api/v1/tasks/{task_id}").status_code == 404
