from tests.conftest import USER_A, USER_B, InMemorySupabaseClient, build_test_client


def test_notes_crud_and_search(fake_db: InMemorySupabaseClient) -> None:
    client, _, _ = build_test_client(user_id=USER_A, db=fake_db)

    n1 = client.post(
        "/api/v1/notes",
        json={
            "title": "Ringkasan Algoritma",
            "content": "Pembahasan divide and conquer serta dynamic programming.",
            "course": "Algoritma",
            "tags": ["uts", "penting"],
        },
    )
    assert n1.status_code == 201
    note_id = n1.json()["id"]

    client.post(
        "/api/v1/notes",
        json={
            "title": "Catatan Basis Data",
            "content": "Normalisasi 3NF dan BCNF.",
            "course": "Basis Data",
        },
    )

    search_res = client.get("/api/v1/notes?q=dynamic")
    assert search_res.status_code == 200
    assert len(search_res.json()) == 1
    assert search_res.json()[0]["id"] == note_id

    upd_res = client.patch(
        f"/api/v1/notes/{note_id}",
        json={"title": "Ringkasan Algoritma Lanjut"},
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["title"] == "Ringkasan Algoritma Lanjut"

    del_res = client.delete(f"/api/v1/notes/{note_id}")
    assert del_res.status_code == 204
    assert len(client.get("/api/v1/notes").json()) == 1


def test_notes_validation_and_isolation(fake_db: InMemorySupabaseClient) -> None:
    client_a, _, _ = build_test_client(user_id=USER_A, db=fake_db)
    client_b, _, _ = build_test_client(user_id=USER_B, db=fake_db)

    assert client_a.post("/api/v1/notes", json={"title": "  "}).status_code == 422

    created = client_a.post(
        "/api/v1/notes",
        json={"title": "Catatan Pribadi A", "content": "Rahasia"},
    ).json()

    assert client_b.get("/api/v1/notes").json() == []
    assert (
        client_b.patch(
            f"/api/v1/notes/{created['id']}", json={"title": "Ubah"}
        ).status_code
        == 404
    )
    assert client_b.delete(f"/api/v1/notes/{created['id']}").status_code == 404
