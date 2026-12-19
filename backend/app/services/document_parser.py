from dataclasses import dataclass
from pathlib import Path

import pymupdf

from app.core.errors import ValidationFailedError

ALLOWED_EXTENSIONS: dict[str, str] = {
    ".pdf": "application/pdf",
    ".txt": "text/plain",
    ".md": "text/markdown",
    ".csv": "text/csv",
}
MAX_EXTRACTED_CHARS = 50_000


@dataclass(frozen=True)
class ParsedDocument:
    """Hasil validasi dan ekstraksi teks dokumen."""

    file_name: str
    extension: str
    mime_type: str
    size_bytes: int
    extracted_text: str


def sanitize_file_name(raw_name: str | None) -> str:
    """Membersihkan nama file dari path traversal agar aman disimpan."""
    if not raw_name:
        raise ValidationFailedError("Nama file tidak boleh kosong.")
    base = Path(raw_name).name.strip()
    if not base:
        raise ValidationFailedError("Nama file tidak valid.")
    return base


def extract_document_text(
    *,
    file_name: str | None,
    content: bytes,
    max_bytes: int,
    declared_mime: str | None = None,
) -> ParsedDocument:
    """Memvalidasi file unggahan dan mengekstrak teksnya dengan PyMuPDF atau UTF-8."""
    clean_name = sanitize_file_name(file_name)
    extension = Path(clean_name).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        allowed = ", ".join(sorted(ALLOWED_EXTENSIONS))
        raise ValidationFailedError(
            f"Jenis file '{extension or 'tanpa ekstensi'}' belum didukung. Gunakan: {allowed}.",
        )

    size_bytes = len(content)
    if size_bytes == 0:
        raise ValidationFailedError("File kosong tidak dapat diproses.")
    if size_bytes > max_bytes:
        max_mb = max_bytes // (1024 * 1024)
        raise ValidationFailedError(
            f"Ukuran file melebihi batas maksimal {max_mb} MB.",
        )

    canonical_mime = ALLOWED_EXTENSIONS[extension]
    mime_type = declared_mime.strip() if declared_mime and declared_mime.strip() else canonical_mime

    if extension == ".pdf":
        if not content.lstrip().startswith(b"%PDF-"):
            raise ValidationFailedError(
                "Isi file tidak cocok dengan format PDF yang valid.",
            )
        try:
            with pymupdf.open(stream=content, filetype="pdf") as pdf:
                pages = [page.get_text("text").strip() for page in pdf]
        except Exception as exc:
            raise ValidationFailedError(
                "File PDF tidak dapat dibaca atau rusak.",
            ) from exc
        extracted = "\n\n".join(text for text in pages if text)
        mime_type = "application/pdf"
    else:
        try:
            extracted = content.decode("utf-8")
        except UnicodeDecodeError:
            try:
                extracted = content.decode("latin-1")
            except UnicodeDecodeError as exc:
                raise ValidationFailedError(
                    "File teks harus berenkode UTF-8.",
                ) from exc

    return ParsedDocument(
        file_name=clean_name,
        extension=extension,
        mime_type=mime_type,
        size_bytes=size_bytes,
        extracted_text=extracted[:MAX_EXTRACTED_CHARS],
    )
