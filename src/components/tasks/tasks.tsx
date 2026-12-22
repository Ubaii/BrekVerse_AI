"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  Clock3,
  ListChecks,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  ApiError,
  createTask,
  deleteTask,
  listTasks,
  updateTask,
  type TaskItem,
  type TaskPriority,
  type TaskStatus,
} from "../../lib/api/backend";
import { useAppPreferences } from "../../lib/preferences";
import { useTranslate } from "../../lib/i18n";

type TasksProps = {
  onNavigate: (id: string) => void;
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: "Tinggi",
  medium: "Sedang",
  low: "Rendah",
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "Belum mulai",
  in_progress: "Dikerjakan",
  done: "Selesai",
};

const inputClass =
  "h-9 w-full rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-bg)] px-3 text-[12.5px] text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)] focus:border-[var(--app-ring)]";

function getTodaySnapshot() {
  const today = new Date();
  return `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;
}

function subscribeToToday(onChange: () => void) {
  window.addEventListener("focus", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.removeEventListener("focus", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

export default function Tasks({ onNavigate }: TasksProps) {
  const t = useTranslate();
  const preferences = useAppPreferences();
  const locale = preferences.language === "en" ? "en-US" : "id-ID";
  const { ready: authReady, user } = useAuth();
  const todaySnapshot = useSyncExternalStore(
    subscribeToToday,
    getTodaySnapshot,
    () => "",
  );
  const todayStartMs = todaySnapshot
    ? (() => {
        const [year, month, day] = todaySnapshot.split("-").map(Number);
        return new Date(year, month, day).getTime();
      })()
    : null;

  const [tasksState, setTasksState] = useState<TaskItem[]>([]);
  const [settledUserId, setSettledUserId] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");

  const tasks = user ? tasksState : [];
  const error = user ? errorState : null;
  const loading = Boolean(authReady && user && settledUserId !== user.id);
  const setTasks = setTasksState;
  const setError = setErrorState;

  useEffect(() => {
    if (!authReady || !user) return;

    let cancelled = false;
    const currentUserId = user.id;

    listTasks()
      .then((rows) => {
        if (!cancelled) {
          setTasksState(rows);
          setErrorState(null);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setErrorState(
          err instanceof ApiError
            ? err.message
            : "Gagal memuat daftar tugas dari backend.",
        );
      })
      .finally(() => {
        if (!cancelled) setSettledUserId(currentUserId);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || saving) return;

    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      setError("Judul tugas tidak boleh kosong.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const created = await createTask({
        title: cleanedTitle,
        course: course.trim() || null,
        due_at: dueDate ? new Date(`${dueDate}T23:59:00`).toISOString() : null,
        priority,
      });
      setTasks((prev) => [created, ...prev]);
      setTitle("");
      setCourse("");
      setDueDate("");
      setPriority("medium");
      setComposerOpen(false);
    } catch (err: unknown) {
      setError(
        err instanceof ApiError ? err.message : "Gagal menyimpan tugas.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (task: TaskItem, nextStatus: TaskStatus) => {
    if (busyId) return;
    setBusyId(task.id);
    setError(null);
    try {
      const updated = await updateTask(task.id, { status: nextStatus });
      setTasks((prev) =>
        prev.map((item) => (item.id === task.id ? updated : item)),
      );
    } catch (err: unknown) {
      setError(
        err instanceof ApiError ? err.message : "Gagal memperbarui status.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (taskId: string) => {
    if (busyId) return;
    setBusyId(taskId);
    setError(null);
    try {
      await deleteTask(taskId);
      setTasks((prev) => prev.filter((item) => item.id !== taskId));
    } catch (err: unknown) {
      setError(
        err instanceof ApiError ? err.message : "Gagal menghapus tugas.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const completedCount = tasks.filter((item) => item.status === "done").length;
  const incompleteCount = tasks.length - completedCount;
  const upcomingDeadlines = tasks
    .filter((item) => item.status !== "done" && item.due_at)
    .sort((a, b) => (a.due_at ?? "").localeCompare(b.due_at ?? ""));
  const nextDeadlineLabel = upcomingDeadlines[0]?.due_at
    ? new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
      }).format(new Date(upcomingDeadlines[0].due_at))
    : "—";

  const metrics = [
    {
      label: "Total tugas",
      value: user && !error ? String(tasks.length) : "—",
      note: user ? "Tersimpan di akunmu" : "Menunggu data tugas",
      icon: ListChecks,
    },
    {
      label: "Belum selesai",
      value: user && !error ? String(incompleteCount) : "—",
      note: user ? "Status belum selesai & dikerjakan" : "Menunggu data tugas",
      icon: Clock3,
    },
    {
      label: "Selesai",
      value: user && !error ? String(completedCount) : "—",
      note: user ? "Sudah ditandai selesai" : "Menunggu data tugas",
      icon: CheckCircle2,
    },
    {
      label: "Deadline terdekat",
      value: user && !error ? nextDeadlineLabel : "—",
      note: upcomingDeadlines[0]?.title ?? "Belum ada deadline terdekat",
      icon: CalendarDays,
    },
  ];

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
              {t("Tugas")}
            </h1>
            <p className="mb-0 mt-1.5 max-w-[620px] text-[13px] leading-relaxed text-[var(--app-muted)]">
              {t("Pantau daftar tugas, status pengerjaan, dan deadline.")}
            </p>
          </div>
          <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[var(--app-line)] px-3 text-[11px] text-[var(--app-muted)]">
            <CircleHelp size={13} aria-hidden="true" />
            {statusBadge}
          </span>
        </header>

        <section
          aria-label={t("Ringkasan tugas")}
          className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          {metrics.map(({ label, value, note, icon: Icon }, index) => (
            <article
              key={label}
              className="app-rise group rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--app-line-strong)]"
              style={{ animationDelay: `${index * 45}ms` }}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="m-0 text-[12px] text-[var(--app-muted)]">
                  {t(label)}
                </p>
                <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-[var(--app-line)] bg-[var(--app-hover)] text-[var(--app-text-soft)] transition-transform duration-200 group-hover:scale-105">
                  <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
                </span>
              </div>
              <p className="mb-0 mt-2 text-[27px] font-semibold leading-none text-[var(--app-text-strong)]">
                {value}
              </p>
              <p className="mb-0 mt-2 truncate text-[10.5px] text-[var(--app-muted)]">
                {t(note)}
              </p>
            </article>
          ))}
        </section>

        <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
          <section className="min-w-0 overflow-hidden rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)]">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--app-line)] px-4 py-4 sm:px-5">
              <div>
                <h2 className="m-0 text-[14px] font-semibold text-[var(--app-text)]">
                  {t("Semua tugas")}
                </h2>
                <p className="mb-0 mt-1 text-[11.5px] text-[var(--app-muted)]">
                  {user
                    ? t("Daftar tugas tersimpan di akun BrekVerse AI.")
                    : t("Masuk terlebih dahulu untuk menyimpan tugas.")}
                </p>
              </div>
              <button
                type="button"
                disabled={!user}
                onClick={() => setComposerOpen((prev) => !prev)}
                title={
                  user
                    ? t("Tambah tugas")
                    : t("Masuk terlebih dahulu untuk menambah tugas.")
                }
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[var(--app-line-strong)] px-3 text-[12px] font-medium text-[var(--app-text)] transition-colors hover:bg-[var(--app-hover)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {composerOpen ? (
                  <X size={15} aria-hidden="true" />
                ) : (
                  <Plus size={15} aria-hidden="true" />
                )}
                {composerOpen ? t("Tutup") : t("Tambah tugas")}
              </button>
            </header>

            {composerOpen && user ? (
              <form
                onSubmit={handleCreate}
                className="grid gap-3 border-b border-[var(--app-line)] bg-[var(--app-hover)]/40 p-4 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_150px_120px_auto] sm:items-end sm:px-5"
              >
                <label className="grid gap-1 text-[11px] text-[var(--app-muted)]">
                  {t("Nama tugas")}
                  <input
                    id="task-title"
                    name="title"
                    type="text"
                    required
                    maxLength={200}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder={t("Contoh: Tugas Resume Jurnal")}
                    className={inputClass}
                  />
                </label>
                <label className="grid gap-1 text-[11px] text-[var(--app-muted)]">
                  {t("Mata kuliah/kategori")}
                  <input
                    id="task-course"
                    name="course"
                    type="text"
                    maxLength={120}
                    value={course}
                    onChange={(event) => setCourse(event.target.value)}
                    placeholder={t("Opsional")}
                    className={inputClass}
                  />
                </label>
                <label className="grid gap-1 text-[11px] text-[var(--app-muted)]">
                  {t("Deadline")}
                  <input
                    id="task-due-date"
                    name="due_date"
                    type="date"
                    value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="grid gap-1 text-[11px] text-[var(--app-muted)]">
                  {t("Prioritas")}
                  <select
                    id="task-priority"
                    name="priority"
                    value={priority}
                    onChange={(event) =>
                      setPriority(event.target.value as TaskPriority)
                    }
                    className={inputClass}
                  >
                    <option value="high">{t("Tinggi")}</option>
                    <option value="medium">{t("Sedang")}</option>
                    <option value="low">{t("Rendah")}</option>
                  </select>
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-[var(--app-contrast)] px-4 text-[12px] font-medium text-[var(--app-contrast-text)] transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {saving ? t("Menyimpan...") : t("Simpan")}
                </button>
              </form>
            ) : null}

            {error ? (
              <p
                role="alert"
                className="m-4 rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-hover)] px-3 py-2 text-[12px] text-[var(--app-text-soft)]"
              >
                {t(error)}
              </p>
            ) : null}

            <div className="hidden grid-cols-[minmax(220px,1.5fr)_minmax(120px,1fr)_minmax(110px,1fr)_90px_130px_40px] gap-3 border-b border-[var(--app-line)] px-5 py-2.5 text-[10.5px] font-medium text-[var(--app-muted)] sm:grid">
              <span>{t("Nama tugas")}</span>
              <span>{t("Mata kuliah")}</span>
              <span>{t("Deadline")}</span>
              <span>{t("Prioritas")}</span>
              <span>{t("Status")}</span>
              <span className="sr-only">{t("Hapus")}</span>
            </div>

            {loading ? (
              <div className="grid min-h-[260px] place-items-center px-5 py-10 text-[12.5px] text-[var(--app-muted)]">
                {t("Memuat daftar tugas...")}
              </div>
            ) : tasks.length === 0 ? (
              <div className="grid min-h-[300px] place-items-center px-5 py-10 text-center sm:min-h-[340px]">
                <div className="max-w-[420px]">
                  <span className="mx-auto mb-4 grid size-12 place-items-center rounded-xl border border-[var(--app-line)] bg-[var(--app-hover)] text-[var(--app-text-soft)]">
                    <ListChecks size={21} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <h3 className="m-0 text-[16px] font-semibold text-[var(--app-text)]">
                    {t("Belum ada daftar tugas")}
                  </h3>
                  <p className="mb-0 mt-2 text-[12px] leading-relaxed text-[var(--app-muted)]">
                    {user
                      ? t(
                          "Klik Tambah tugas di atas atau minta Brexa membuatkan tugas lewat chat.",
                        )
                      : t(
                          "Masuk ke akunmu terlebih dahulu untuk menyimpan dan memantau daftar tugas.",
                        )}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate("calendar")}
                    className="mt-5 inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-[var(--app-line-strong)] px-3 text-[11.5px] font-medium text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
                  >
                    <CalendarDays size={14} aria-hidden="true" />
                    {t("Lihat kalender")}
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <ul className="m-0 divide-y divide-[var(--app-line)] p-0 list-none">
                {tasks.map((task) => {
                  const dueText = task.due_at
                    ? new Intl.DateTimeFormat(locale, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      }).format(new Date(task.due_at))
                    : "—";
                  const priorityTone =
                    task.priority === "high"
                      ? "bg-rose-500"
                      : task.priority === "medium"
                        ? "bg-amber-500"
                        : "bg-emerald-500";
                  const isOverdue =
                    task.status !== "done" &&
                    task.due_at !== null &&
                    todayStartMs !== null &&
                    new Date(task.due_at).getTime() < todayStartMs;
                  return (
                    <li
                      key={task.id}
                      className="grid items-center gap-2 px-4 py-3 transition-colors hover:bg-[var(--app-hover)]/50 sm:grid-cols-[minmax(220px,1.5fr)_minmax(120px,1fr)_minmax(110px,1fr)_90px_130px_40px] sm:gap-3 sm:px-5"
                    >
                      <span
                        className={`flex items-center gap-2 text-[13px] font-medium ${
                          task.status === "done"
                            ? "text-[var(--app-muted)] line-through"
                            : "text-[var(--app-text)]"
                        }`}
                      >
                        <span
                          className={`size-1.5 shrink-0 rounded-full ${
                            task.status === "done"
                              ? "bg-[var(--app-line-strong)]"
                              : task.status === "in_progress"
                                ? "app-live-dot bg-sky-500"
                                : "bg-[var(--app-muted)]"
                          }`}
                          aria-hidden="true"
                        />
                        <span className="min-w-0 truncate">{task.title}</span>
                      </span>
                      <span className="truncate text-[12px] text-[var(--app-muted)]">
                        {task.course || "—"}
                      </span>
                      <span
                        className={`text-[12px] ${
                          isOverdue
                            ? "font-medium text-rose-400"
                            : "text-[var(--app-muted)]"
                        }`}
                      >
                        {dueText}
                        {isOverdue ? ` · ${t("Terlambat")}` : ""}
                      </span>
                      <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[var(--app-line)] bg-[var(--app-bg)] px-2 py-1 text-[10.5px] text-[var(--app-text-soft)]">
                        <span
                          className={`size-1.5 rounded-full ${priorityTone}`}
                          aria-hidden="true"
                        />
                        {t(PRIORITY_LABELS[task.priority])}
                      </span>
                      <select
                        id={`task-status-${task.id}`}
                        name={`task-status-${task.id}`}
                        aria-label={`${t("Status")} ${task.title}`}
                        value={task.status}
                        disabled={busyId === task.id}
                        onChange={(event) =>
                          void handleStatusChange(
                            task,
                            event.target.value as TaskStatus,
                          )
                        }
                        className="h-8 rounded-lg border border-[var(--app-line)] bg-[var(--app-bg)] px-2 text-[11.5px] text-[var(--app-text)] outline-none focus:border-[var(--app-ring)]"
                      >
                        <option value="todo">{t(STATUS_LABELS.todo)}</option>
                        <option value="in_progress">
                          {t(STATUS_LABELS.in_progress)}
                        </option>
                        <option value="done">{t(STATUS_LABELS.done)}</option>
                      </select>
                      <button
                        type="button"
                        disabled={busyId === task.id}
                        onClick={() => void handleDelete(task.id)}
                        aria-label={`${t("Hapus")} ${task.title}`}
                        className="grid size-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-[var(--app-muted)] transition-colors hover:bg-[var(--app-hover)] hover:text-red-400 disabled:opacity-50"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <aside className="grid gap-4">
            <section className="app-rise rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="m-0 text-[12.5px] font-semibold text-[var(--app-text)]">
                  {t("Progres tugas")}
                </h2>
                <span className="text-[11px] font-medium tabular-nums text-[var(--app-text-soft)]">
                  {user && !error && tasks.length > 0
                    ? `${Math.round((completedCount / tasks.length) * 100)}%`
                    : "—"}
                </span>
              </div>
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--app-hover)]"
                role="progressbar"
                aria-label={t("Progres tugas")}
                aria-valuemin={0}
                aria-valuemax={tasks.length}
                aria-valuenow={completedCount}
              >
                <div
                  className="h-full rounded-full bg-[var(--app-contrast)] transition-[width] duration-500"
                  style={{
                    width:
                      user && !error && tasks.length > 0
                        ? `${(completedCount / tasks.length) * 100}%`
                        : "0%",
                  }}
                />
              </div>
              <p className="mb-0 mt-2 text-[11px] text-[var(--app-muted)]">
                {user && !error
                  ? `${completedCount} ${t("dari")} ${tasks.length} ${t("selesai")}`
                  : t("Menunggu data tugas")}
              </p>
            </section>

            <section className="rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4">
              <h2 className="m-0 text-[12.5px] font-semibold text-[var(--app-text)]">
                {t("Pengingat")}
              </h2>
              <p className="mb-0 mt-2 text-[11.5px] leading-relaxed text-[var(--app-muted)]">
                {upcomingDeadlines[0]
                  ? `${t("Deadline terdekat")}: ${upcomingDeadlines[0].title} (${nextDeadlineLabel}).`
                  : t(
                      "Pengingat deadline akan muncul setelah tugas dengan tanggal tenggat tersimpan.",
                    )}
              </p>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
