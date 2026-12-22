"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  CircleHelp,
  FileText,
  NotebookPen,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  ApiError,
  createNote,
  deleteNote,
  listNotes,
  updateNote,
  type NoteItem,
} from "../../lib/api/backend";
import { useTranslate } from "../../lib/i18n";

const fieldClass =
  "h-10 w-full rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-bg)] px-3 text-[12.5px] text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)] focus:border-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-60";

export default function Notes() {
  const t = useTranslate();
  const { ready: authReady, user } = useAuth();

  const [notesState, setNotesState] = useState<NoteItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<string | null>(null);

  const notes = user ? notesState : [];
  const error = user ? errorState : null;
  const setNotes = setNotesState;
  const setError = setErrorState;

  useEffect(() => {
    if (!authReady || !user) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      setErrorState(null);
      listNotes(searchQuery)
        .then((rows) => {
          if (cancelled) return;
          setNotesState(rows);
          if (selectedId) {
            const match = rows.find((item) => item.id === selectedId);
            if (!match) {
              setSelectedId(null);
            }
          }
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setErrorState(
            err instanceof ApiError
              ? err.message
              : "Gagal memuat catatan dari backend.",
          );
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [authReady, user, searchQuery, selectedId]);

  const startNewNote = () => {
    setSelectedId(null);
    setTitle("");
    setContent("");
    setNotice(null);
    setError(null);
  };

  const selectNote = (note: NoteItem) => {
    setSelectedId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setNotice(null);
    setError(null);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || saving) return;

    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      setError("Judul catatan tidak boleh kosong.");
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      if (selectedId) {
        const updated = await updateNote(selectedId, {
          title: cleanedTitle,
          content,
        });
        setNotes((prev) =>
          prev.map((item) => (item.id === selectedId ? updated : item)),
        );
        setNotice("Catatan diperbarui.");
      } else {
        const created = await createNote({
          title: cleanedTitle,
          content,
        });
        setNotes((prev) => [created, ...prev]);
        setSelectedId(created.id);
        setNotice("Catatan baru disimpan.");
      }
    } catch (err: unknown) {
      setError(
        err instanceof ApiError ? err.message : "Gagal menyimpan catatan.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (noteId: string) => {
    if (!user || saving) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await deleteNote(noteId);
      setNotes((prev) => prev.filter((item) => item.id !== noteId));
      if (selectedId === noteId) {
        setSelectedId(null);
        setTitle("");
        setContent("");
      }
      setNotice("Catatan dihapus.");
    } catch (err: unknown) {
      setError(
        err instanceof ApiError ? err.message : "Gagal menghapus catatan.",
      );
    } finally {
      setSaving(false);
    }
  };

  const statusBadge = !authReady
    ? t("Memeriksa sesi...")
    : !user
      ? t("Belum masuk")
      : error
        ? t("Backend belum terhubung")
        : t("Terhubung ke Supabase");

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1440px] px-3 py-5 sm:px-5 sm:py-7">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1.5 mt-0 text-[11px] font-medium tracking-[0.07em] text-[var(--app-muted)] uppercase">
              {t("Ruang kerja akademik")}
            </p>
            <h1 className="m-0 text-[26px] font-semibold tracking-[-0.025em] text-[var(--app-text-strong)] sm:text-[30px]">
              {t("Catatan")}
            </h1>
            <p className="mb-0 mt-1.5 max-w-[620px] text-[13px] leading-relaxed text-[var(--app-muted)]">
              {t("Ruang untuk menyimpan catatan kuliah dan ide belajar.")}
            </p>
          </div>
          <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[var(--app-line)] px-3 text-[11px] text-[var(--app-muted)]">
            <CircleHelp size={13} aria-hidden="true" />
            {statusBadge}
          </span>
        </header>

        <div className="grid min-h-[520px] gap-4 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.7fr)]">
          <section className="app-rise flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)]">
            <header className="flex items-center justify-between gap-3 border-b border-[var(--app-line)] px-4 py-4">
              <div>
                <h2 className="m-0 text-[13px] font-semibold text-[var(--app-text)]">
                  {t("Daftar catatan")}
                </h2>
                <p className="mb-0 mt-1 text-[11px] text-[var(--app-muted)]">
                  {user
                    ? `${notes.length} ${t("catatan tersimpan")}`
                    : t("Masuk untuk memuat catatan")}
                </p>
              </div>
              <button
                type="button"
                disabled={!user}
                onClick={startNewNote}
                title={
                  user
                    ? t("Buat catatan")
                    : t("Masuk untuk membuat catatan")
                }
                aria-label={t("Buat catatan")}
                className="grid size-9 cursor-pointer place-items-center rounded-lg border border-[var(--app-line-strong)] text-[var(--app-text)] transition-colors hover:bg-[var(--app-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </header>

            <div className="border-b border-[var(--app-line)] p-3">
              <label className="sr-only" htmlFor="notes-search">
                {t("Cari catatan")}
              </label>
              <div className="relative">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--app-muted)]"
                  aria-hidden="true"
                />
                <input
                  id="notes-search"
                  name="notes-search"
                  type="search"
                  disabled={!user}
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={t("Cari judul atau isi catatan")}
                  className={`${fieldClass} pl-9`}
                />
              </div>
            </div>

            {loading ? (
              <div className="grid flex-1 place-items-center px-5 py-10 text-[12px] text-[var(--app-muted)]">
                {t("Memuat catatan...")}
              </div>
            ) : notes.length === 0 ? (
              <div className="grid flex-1 place-items-center px-5 py-10 text-center">
                <div className="max-w-[300px]">
                  <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl border border-[var(--app-line)] bg-[var(--app-hover)] text-[var(--app-text-soft)]">
                    <NotebookPen size={19} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <h3 className="m-0 text-[13px] font-semibold text-[var(--app-text)]">
                    {t("Belum ada catatan")}
                  </h3>
                  <p className="mb-0 mt-1.5 text-[11.5px] leading-relaxed text-[var(--app-muted)]">
                    {user
                      ? t("Tulis judul dan isi di editor sebelah kanan lalu klik Simpan.")
                      : t("Masuk terlebih dahulu untuk melihat atau membuat catatan.")}
                  </p>
                </div>
              </div>
            ) : (
              <ul className="m-0 flex-1 divide-y divide-[var(--app-line)] overflow-y-auto p-0 list-none">
                {notes.map((note) => {
                  const isActive = note.id === selectedId;
                  return (
                    <li key={note.id} className="flex items-center gap-1 pr-2">
                      <button
                        type="button"
                        onClick={() => selectNote(note)}
                        aria-current={isActive ? "true" : undefined}
                        className={`relative min-w-0 flex-1 cursor-pointer border-0 px-4 py-3 text-left transition-colors ${
                          isActive
                            ? "bg-[var(--app-active)] text-[var(--app-text-strong)]"
                            : "bg-transparent text-[var(--app-text)] hover:bg-[var(--app-hover)]"
                        }`}
                      >
                        {isActive ? (
                          <span
                            className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-[var(--app-contrast)]"
                            aria-hidden="true"
                          />
                        ) : null}
                        <span className="block truncate text-[12.5px] font-medium">
                          {note.title}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-[var(--app-muted)]">
                          {note.content.trim() || t("Catatan kosong")}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(note.id)}
                        disabled={saving}
                        aria-label={`${t("Hapus")} ${note.title}`}
                        className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-red-400"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <form
            onSubmit={handleSave}
            className="app-rise flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)]"
            style={{ animationDelay: "60ms" }}
          >
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--app-line)] px-4 py-4 sm:px-5">
              <div>
                <h2 className="m-0 flex items-center gap-2 text-[13px] font-semibold text-[var(--app-text)]">
                  {selectedId ? t("Edit catatan") : t("Editor catatan")}
                  {selectedId ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--app-line)] bg-[var(--app-bg)] px-2 py-0.5 text-[9.5px] font-medium text-[var(--app-muted)]">
                      <span
                        className="app-live-dot size-1.5 rounded-full bg-emerald-500"
                        aria-hidden="true"
                      />
                      {t("Catatan aktif")}
                    </span>
                  ) : null}
                </h2>
                <p className="mb-0 mt-1 text-[11px] text-[var(--app-muted)]">
                  {t("Pilih catatan untuk melihat atau mengubah isinya.")}
                </p>
              </div>
              <button
                type="submit"
                disabled={!user || saving}
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg bg-[var(--app-contrast)] px-3.5 text-[11.5px] font-medium text-[var(--app-contrast-text)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save size={14} aria-hidden="true" />
                {saving ? t("Menyimpan...") : t("Simpan")}
              </button>
            </header>

            <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
              {error ? (
                <p
                  role="alert"
                  className="m-0 rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-hover)] px-3 py-2 text-[12px] text-[var(--app-text-soft)]"
                >
                  {t(error)}
                </p>
              ) : null}

              {notice ? (
                <p
                  role="status"
                  className="m-0 rounded-lg border border-[var(--app-line)] bg-[var(--app-hover)] px-3 py-2 text-[12px] text-[var(--app-text-soft)]"
                >
                  {t(notice)}
                </p>
              ) : null}

              <label className="grid gap-1.5 text-[11px] font-medium text-[var(--app-text-soft)]">
                {t("Judul catatan")}
                <input
                  id="note-title"
                  name="title"
                  type="text"
                  disabled={!user || saving}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={200}
                  placeholder={t("Judul catatan")}
                  className={fieldClass}
                />
              </label>

              <label className="grid gap-1.5 text-[11px] font-medium text-[var(--app-text-soft)]">
                {t("Isi catatan")}
                <textarea
                  id="note-content"
                  name="content"
                  disabled={!user || saving}
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder={t("Isi catatan")}
                  className="min-h-[230px] w-full resize-y rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-bg)] px-3 py-2.5 text-[12.5px] leading-relaxed text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)] focus:border-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-60"
                />
              </label>

              <div className="mt-auto flex items-start gap-2.5 rounded-lg border border-[var(--app-line)] px-3 py-3">
                <FileText
                  size={15}
                  className="mt-0.5 shrink-0 text-[var(--app-muted)]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="m-0 text-[11px] leading-relaxed text-[var(--app-muted)]">
                    {user
                      ? t("Catatan disimpan langsung ke akun Supabase milikmu.")
                      : t("Masuk terlebih dahulu untuk menyimpan catatan.")}
                  </p>
                  <p className="m-0 mt-1 text-[10.5px] tabular-nums text-[var(--app-muted)]">
                    {content.trim()
                      ? content.trim().split(/\s+/).length
                      : 0}{" "}
                    {t("Kata")} · {content.length} {t("karakter")}
                  </p>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
