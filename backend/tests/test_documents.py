import pymupdf

from tests.conftest import USER_A, InMemorySupabaseClient, build_test_client


def _make_sample_pdf(text: str) -> bytes:
    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text((72, 72), text)
    raw = doc.tobytes()
    doc.close()
    return raw


def test_upload_txt_and_pdf_extracts_text(fake_db: InMemorySupabaseClient) -> None:
    client, db, _ = build_test_client(user_id=USER_A, db=fake_db)

    txt_res = client.post(
        "/api/v1/documents/upload",
        files={"file": ("catatan.txt", b"Deadline tugas: 24 Desember.", "text/plain")},
    )
    assert txt_res.status_code == 201
    txt_doc = txt_res.json()
    assert txt_doc["status"] == "ready"
    assert "Deadline tugas: 24 Desember." in txt_doc["extracted_text"]

    pdf_bytes = _make_sample_pdf("Silabus BrekVerse AI Deadline 30 Desember")
    pdf_res = client.post(
        "/api/v1/documents/upload",
        files={"file": ("silabus.pdf", pdf_bytes, "application/pdf")},
    )
    assert pdf_res.status_code == 201
    pdf_doc = pdf_res.json()
    assert pdf_doc["status"] == "ready"
    assert "Silabus BrekVerse AI" in pdf_doc["extracted_text"]
    assert len(db.storage) == 2

    assert len(client.get("/api/v1/documents").json()) == 2
    assert client.delete(f"/api/v1/documents/{pdf_doc['id']}").status_code == 204
    assert len(db.storage) == 1


def test_upload_rejects_unsupported_oversize_and_fake_pdf(
    fake_db: InMemorySupabaseClient,
) -> None:
    client, _, _ = build_test_client(user_id=USER_A, db=fake_db)

    bad_ext = client.post(
        "/api/v1/documents/upload",
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_ext.status_code == 422

    too_big = client.post(
        "/api/v1/documents/upload",
        files={"file": ("besar.txt", b"a" * (10 * 1024 * 1024 + 1), "text/plain")},
    )
    assert too_big.status_code == 422

    fake_pdf = client.post(
        "/api/v1/documents/upload",
        files={"file": ("palsu.pdf", b"bukan pdf asli", "application/pdf")},
    )
    assert fake_pdf.status_code == 422
