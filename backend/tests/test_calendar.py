from datetime import datetime, timezone

from tests.conftest import USER_A, USER_B, InMemorySupabaseClient, build_test_client


def test_calendar_crud_and_date_filter(fake_db: InMemorySupabaseClient) -> None:
    client, _, _ = build_test_client(user_id=USER_A, db=fake_db)

    e1 = client.post(
        "/api/v1/calendar/events",
        json={
            "title": "Kuliah Kecerdasan Buatan",
            "starts_at": "2026-12-20T09:00:00Z",
            "ends_at": "2026-12-20T11:00:00Z",
            "location": "Ruang 301",
        },
    )
    assert e1.status_code == 201
    event_id = e1.json()["id"]

    client.post(
        "/api/v1/calendar/events",
        json={
            "title": "Presentasi Proyek",
            "starts_at": "2026-12-25T13:00:00Z",
            "ends_at": "2026-12-25T15:00:00Z",
        },
    )

    filtered = client.get(
        "/api/v1/calendar/events",
        params={"from": "2026-12-19T00:00:00Z", "to": "2026-12-21T23:59:59Z"},
    )
    assert filtered.status_code == 200
    assert len(filtered.json()) == 1
    assert filtered.json()[0]["id"] == event_id

    upd = client.patch(
        f"/api/v1/calendar/events/{event_id}",
        json={"location": "Lab AI"},
    )
    assert upd.status_code == 200
    assert upd.json()["location"] == "Lab AI"

    assert client.delete(f"/api/v1/calendar/events/{event_id}").status_code == 204


def test_calendar_rejects_invalid_range_and_isolates_user(
    fake_db: InMemorySupabaseClient,
) -> None:
    client_a, _, _ = build_test_client(user_id=USER_A, db=fake_db)
    client_b, _, _ = build_test_client(user_id=USER_B, db=fake_db)

    invalid = client_a.post(
        "/api/v1/calendar/events",
        json={
            "title": "Jadwal Terbalik",
            "starts_at": "2026-12-20T12:00:00Z",
            "ends_at": "2026-12-20T10:00:00Z",
        },
    )
    assert invalid.status_code == 422

    created = client_a.post(
        "/api/v1/calendar/events",
        json={
            "title": "Agenda A",
            "starts_at": "2026-12-20T09:00:00Z",
            "ends_at": "2026-12-20T10:00:00Z",
        },
    ).json()

    assert client_b.get("/api/v1/calendar/events").json() == []
    assert (
        client_b.patch(
            f"/api/v1/calendar/events/{created['id']}",
            json={"title": "Bajak"},
        ).status_code
        == 404
    )
    assert (
        client_b.delete(f"/api/v1/calendar/events/{created['id']}").status_code == 404
    )


def test_calendar_normalizes_naive_datetimes_to_utc(
    fake_db: InMemorySupabaseClient,
) -> None:
    client, _, _ = build_test_client(user_id=USER_A, db=fake_db)
    created = client.post(
        "/api/v1/calendar/events",
        json={
            "title": "Agenda lokal",
            "starts_at": "2026-12-20T09:00:00",
            "ends_at": "2026-12-20T10:00:00",
        },
    )

    assert created.status_code == 201
    starts_at = datetime.fromisoformat(
        created.json()["starts_at"].replace("Z", "+00:00"),
    )
    assert starts_at.tzinfo == timezone.utc
    filtered = client.get(
        "/api/v1/calendar/events",
        params={"from": "2026-12-20T08:00:00", "to": "2026-12-20T11:00:00"},
    )
    assert filtered.status_code == 200
    assert len(filtered.json()) == 1
