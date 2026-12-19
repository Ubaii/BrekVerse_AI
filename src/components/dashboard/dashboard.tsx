"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  Clock,
  FileText,
  Flame,
  ListChecks,
  MessageSquare,
  Plug,
  ShieldCheck,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { useAppPreferences } from "../../lib/preferences";
import { useTranslate } from "../../lib/i18n";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  ApiError,
  decideApproval,
  fetchBackendHealth,
  fetchDashboardSummary,
  listApprovals,
  listTasks,
  type ApprovalItem,
  type DashboardSummary,
  type HealthStatus,
  type TaskItem,
} from "../../lib/api/backend";

type DashboardProps = {
  onNavigate: (id: string) => void;
};

type DashboardSectionId =
  | "overview"
  | "today"
  | "streak"
  | "activity"
  | "agent"
  | "recent";

/* ------------------------------------------------------------------ */
/* Tanggal (aman untuk hydration, tanpa setState di effect)            */
/* ------------------------------------------------------------------ */

const subscribeNoop = () => () => {};

// Snapshot berupa angka (awal hari ini) supaya nilainya stabil antar render.
const getTodayStart = (): number | null => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

// Di server tidak ada tanggal, jadi hydration tetap cocok.
const getServerToday = (): number | null => null;

/* ------------------------------------------------------------------ */
/* Data statis (struktur UI saja, bukan data akun)                     */
/* ------------------------------------------------------------------ */

const weekdaysFor = (locale: string) =>
  Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(locale, { weekday: "short" }).format(
      new Date(2025, 0, 6 + index),
    ),
  );

const KPI: {
  label: string;
  value: string;
  note: string;
  icon: LucideIcon;
  destination: string;
}[] = [
  {
    label: "Tugas aktif",
    value: "—",
    note: "Penyimpanan tugas belum terhubung",
    icon: ListChecks,
    destination: "tasks",
  },
  {
    label: "Deadline 7 hari",
    value: "—",
    note: "Menunggu data tugas",
    icon: Clock,
    destination: "tasks",
  },
  {
    label: "Dokumen diproses",
    value: "—",
    note: "Pemrosesan dokumen belum aktif",
    icon: FileText,
    destination: "chat",
  },
  {
    label: "Menunggu persetujuan",
    value: "—",
    note: "Agent belum menjalankan tindakan",
    icon: ShieldCheck,
    destination: "chat",
  },
];

const FEATURE_STATUS: {
  label: string;
  detail: string;
  status: string;
  icon: LucideIcon;
}[] = [
  {
    label: "Tugas & deadline",
    detail: "Penyimpanan tugas belum terhubung",
    status: "Belum terhubung",
    icon: ListChecks,
  },
  {
    label: "Dokumen",
    detail: "Pemrosesan dokumen belum aktif",
    status: "Belum terhubung",
    icon: FileText,
  },
  {
    label: "Agent & persetujuan",
    detail: "Backend agent belum terhubung.",
    status: "Belum terhubung",
    icon: Workflow,
  },
  {
    label: "Integrasi",
    detail: "Belum ada layanan yang terhubung.",
    status: "Belum terhubung",
    icon: Plug,
  },
];

const SHORTCUTS: {
  label: string;
  detail: string;
  icon: LucideIcon;
  destination: string;
}[] = [
  {
    label: "Tugas",
    detail: "Kelola daftar tugas",
    icon: ListChecks,
    destination: "tasks",
  },
  {
    label: "Kalender",
    detail: "Lihat jadwal dan deadline",
    icon: CalendarDays,
    destination: "calendar",
  },
  {
    label: "Chat",
    detail: "Tanya dan rangkum bersama AI",
    icon: MessageSquare,
    destination: "chat",
  },
  {
    label: "Integrasi",
    detail: "Lihat layanan yang direncanakan",
    icon: Plug,
    destination: "integrations",
  },
];

const PRIORITY_ROWS: { label: string; note: string }[] = [
  { label: "Tinggi", note: "Deadline dekat atau tugas penting" },
  { label: "Sedang", note: "Perlu selesai minggu ini" },
  { label: "Rendah", note: "Bisa dijadwalkan nanti" },
];

const TASK_STATUS_ROWS: { label: string; note: string }[] = [
  { label: "Belum mulai", note: "Belum ada progres" },
  { label: "Dikerjakan", note: "Sedang berjalan" },
  { label: "Selesai", note: "Sudah ditandai selesai" },
];

const TASK_SOURCES: { label: string; detail: string; icon: LucideIcon }[] = [
  {
    label: "Input manual",
    detail: "Tulis tugas dan deadline setelah penyimpanan tersedia.",
    icon: ListChecks,
  },
  {
    label: "Dari dokumen",
    detail: "Minta AI membaca PDF tugas dan mengambil deadline.",
    icon: FileText,
  },
  {
    label: "Dari kalender",
    detail: "Jadwal kuliah dan agenda tersinkron setelah integrasi aktif.",
    icon: CalendarDays,
  },
];

const AGENT_STEPS: { label: string; description: string }[] = [
  { label: "Pahami", description: "Baca instruksi" },
  { label: "Analisis", description: "Cek konteks" },
  { label: "Rencanakan", description: "Susun langkah" },
  { label: "Eksekusi", description: "Jalankan tools" },
  { label: "Verifikasi", description: "Periksa hasil" },
  { label: "Laporkan", description: "Tampilkan ke kamu" },
];

const AGENT_STATUS: {
  label: string;
  detail: string;
  status: string;
  icon: LucideIcon;
}[] = [
  {
    label: "Backend agent",
    detail: "FastAPI dan LangGraph untuk merencanakan serta menjalankan tool.",
    status: "Belum berjalan",
    icon: Bot,
  },
  {
    label: "Gateway AI (NineRouter / OpenRouter)",
    detail: "Gateway model melalui backend FastAPI; chat tamu memakai OpenRouter.",
    status: "Belum terhubung",
    icon: Workflow,
  },
  {
    label: "Tool eksternal",
    detail: "Akses ke kalender, email, dan layanan lain.",
    status: "Belum tersedia",
    icon: Plug,
  },
];

const APPROVAL_ACTIONS: { label: string; detail: string }[] = [
  {
    label: "Ubah atau hapus data",
    detail: "Tugas, catatan, dan pengaturan pengguna.",
  },
  {
    label: "Kirim pesan",
    detail: "Email dan WhatsApp atas namamu.",
  },
  {
    label: "Buat event eksternal",
    detail: "Acara di kalender atau layanan lain.",
  },
];

const AGENT_CAPABILITIES: {
  label: string;
  detail: string;
  icon: LucideIcon;
}[] = [
  {
    label: "Rangkum dokumen tugas",
    detail: "Kirim PDF lewat chat untuk dirangkum.",
    icon: FileText,
  },
  {
    label: "Cari deadline dari PDF",
    detail: "Minta agent membaca tanggal penting.",
    icon: Clock,
  },
  {
    label: "Susun rencana belajar minggu ini",
    detail: "Minta rencana dari daftar tugas.",
    icon: CalendarDays,
  },
];

const ACTIVITY_SUMMARY: { label: string; note: string }[] = [
  { label: "Tugas selesai", note: "Menunggu data tugas" },
  { label: "Sesi belajar", note: "Belum ada sesi tercatat" },
  { label: "Jam belajar", note: "Belum ada durasi tercatat" },
  { label: "Hari aktif", note: "Belum ada hari aktif" },
];

const ACTIVITY_TYPES: { label: string; note: string }[] = [
  { label: "Tugas", note: "Tugas yang diselesaikan" },
  { label: "Dokumen", note: "Dokumen yang diproses" },
  { label: "Percakapan", note: "Sesi chat dengan agent" },
];

const HISTORY_NOTES: string[] = [
  "Riwayat chat, dokumen, dan eksekusi agent akan muncul di sini.",
  "Pesan belum disimpan. Riwayat hanya ada selama halaman terbuka.",
  "Penyimpanan akun belum terhubung.",
];

const RECENT_CATEGORIES: {
  label: string;
  detail: string;
  action: string;
  icon: LucideIcon;
  destination: string;
  section?: DashboardSectionId;
}[] = [
  {
    label: "Chat",
    detail: "Riwayat percakapan belum disimpan.",
    action: "Buka chat",
    icon: MessageSquare,
    destination: "chat",
  },
  {
    label: "Dokumen",
    detail: "Belum ada unggahan karena pemrosesan dokumen belum tersedia.",
    action: "Unggah lewat chat",
    icon: FileText,
    destination: "chat",
  },
  {
    label: "Eksekusi agent",
    detail: "Agent belum pernah menjalankan tindakan.",
    action: "Lihat alur agent",
    icon: Workflow,
    destination: "chat",
    section: "agent",
  },
  {
    label: "Integrasi",
    detail: "Belum ada layanan yang terhubung.",
    action: "Lihat integrasi",
    icon: Plug,
    destination: "integrations",
  },
];

const SECTION_META: Record<
  DashboardSectionId,
  {
    title: string;
    description: string;
    action?: { label: string; destination: string };
  }
> = {
  overview: {
    title: "Ringkasan akademik",
    description: "Status fitur dan ketersediaan data akun",
  },
  today: {
    title: "Tugas hari ini",
    description: "Prioritas dan deadline terdekat",
    action: { label: "Lihat semua tugas", destination: "tasks" },
  },
  streak: {
    title: "Streak belajar",
    description: "Hari berturut-turut kamu menyelesaikan tugas",
  },
  activity: {
    title: "Aktivitas belajar",
    description: "Tugas selesai per hari, 7 hari terakhir",
  },
  agent: {
    title: "Alur agent",
    description: "Status agent dan alur kerja",
    action: { label: "Tanya BrekVerse AI", destination: "chat" },
  },
  recent: {
    title: "Aktivitas terbaru",
    description: "Perubahan dan pekerjaan terakhir",
    action: { label: "Mulai dari chat", destination: "chat" },
  },
};

// Menu ini khusus bagian dashboard. Tujuan yang sudah ada di sidebar utama
// (Tugas, Kalender, Integrasi, Chat) tidak diduplikasi di sini.
const DASHBOARD_SECTIONS: {
  id: DashboardSectionId;
  label: string;
  icon: LucideIcon;
}[] = [
  { id: "overview", label: "Ringkasan", icon: CircleHelp },
  { id: "today", label: "Tugas hari ini", icon: ListChecks },
  { id: "streak", label: "Streak belajar", icon: Flame },
  { id: "activity", label: "Aktivitas belajar", icon: BarChart3 },
  { id: "agent", label: "Alur agent", icon: Workflow },
  { id: "recent", label: "Aktivitas terbaru", icon: Bell },
];

/* ------------------------------------------------------------------ */
/* Komponen kecil (presentasi saja)                                    */
/* ------------------------------------------------------------------ */

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]";

function Panel({
  title,
  description,
  icon: Icon,
  badge,
  action,
  onNavigate,
  className = "",
  children,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  badge?: string;
  action?: { label: string; destination: string };
  onNavigate: (id: string) => void;
  className?: string;
  children: ReactNode;
}) {
  const t = useTranslate();
  return (
    <section
      className={`flex min-w-0 flex-col rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] ${className}`}
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="m-0 text-[13px] font-semibold text-[var(--app-text)]">
              {t(title)}
            </h2>
            {badge ? <StatusBadge label={badge} /> : null}
          </div>
          <p className="mb-0 mt-1 text-[11.5px] text-[var(--app-muted)]">
            {t(description)}
          </p>
        </div>
        <Icon
          size={16}
          strokeWidth={1.8}
          className="mt-0.5 shrink-0 text-[#78b9bd]"
          aria-hidden="true"
        />
      </div>
      <div className="flex-1 p-4">{children}</div>
      {action ? (
        <button
          type="button"
          onClick={() => onNavigate(action.destination)}
          className={`flex min-h-10 w-full items-center justify-between rounded-b-xl border-t border-[var(--app-line)] px-4 text-left text-[11.5px] font-medium text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text-strong)] ${FOCUS}`}
        >
          {t(action.label)}
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      ) : null}
    </section>
  );
}

function StatusBadge({ label }: { label: string }) {
  const t = useTranslate();
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--app-line)] bg-[var(--app-hover)] px-2 py-0.5 text-[10px] leading-[1.6] text-[var(--app-muted)]">
      <span
        className="size-1.5 rounded-full bg-current opacity-60"
        aria-hidden="true"
      />
      {t(label)}
    </span>
  );
}

function StatTile({
  label,
  note,
  icon: Icon,
  value = "—",
}: {
  label: string;
  note: string;
  icon: LucideIcon;
  value?: string;
}) {
  const t = useTranslate();
  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4">
      <span className="flex items-center justify-between gap-2">
        <span className="text-[11.5px] text-[var(--app-muted)]">
          {t(label)}
        </span>
        <Icon
          size={15}
          strokeWidth={1.8}
          className="text-[#78b9bd]"
          aria-hidden="true"
        />
      </span>
      <span className="mt-2 text-[24px] font-semibold leading-none tracking-[-0.03em] text-[var(--app-text-strong)]">
        {value}
      </span>
      <span className="mt-1.5 text-[11px] leading-[1.5] text-[var(--app-muted)]">
        {t(note)}
      </span>
    </div>
  );
}

function InfoRow({
  title,
  detail,
  status,
  icon: Icon,
}: {
  title: string;
  detail: string;
  status?: string;
  icon: LucideIcon;
}) {
  const t = useTranslate();
  return (
    <li className="flex items-start gap-3 rounded-lg border border-[var(--app-line)] px-3 py-2.5">
      <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-[var(--app-hover)] text-[var(--app-text-soft)]">
        <Icon size={14} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-medium text-[var(--app-text)]">
          {t(title)}
        </span>
        <span className="mt-0.5 block text-[11px] leading-[1.5] text-[var(--app-muted)]">
          {t(detail)}
        </span>
      </span>
      {status ? (
        <span className="mt-0.5 hidden shrink-0 sm:block">
          <StatusBadge label={status} />
        </span>
      ) : null}
    </li>
  );
}

function MetricList({
  rows,
}: {
  rows: { label: string; note: string; value?: string | number }[];
}) {
  const t = useTranslate();
  return (
    <ul className="m-0 flex list-none flex-col divide-y divide-[var(--app-line)] p-0">
      {rows.map((row) => (
        <li
          key={row.label}
          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
        >
          <span className="min-w-0">
            <span className="block text-[12px] text-[var(--app-text)]">
              {t(row.label)}
            </span>
            <span className="mt-0.5 block text-[10.5px] text-[var(--app-muted)]">
              {t(row.note)}
            </span>
          </span>
          <span className="shrink-0 text-[13px] text-[var(--app-text-soft)] tabular-nums">
            {row.value !== undefined ? row.value : "—"}
          </span>
        </li>
      ))}
    </ul>
  );
}

function QuickLink({
  label,
  detail,
  icon: Icon,
  onClick,
}: {
  label: string;
  detail: string;
  icon: LucideIcon;
  onClick: () => void;
}) {
  const t = useTranslate();
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-center gap-3 rounded-lg border border-[var(--app-line)] px-3 py-2.5 text-left transition-colors hover:border-[var(--app-line-strong)] hover:bg-[var(--app-hover)] ${FOCUS}`}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-[var(--app-hover)] text-[var(--app-text-soft)]">
        <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12.5px] font-medium text-[var(--app-text)]">
          {t(label)}
        </span>
        <span className="mt-0.5 block text-[11px] leading-[1.5] text-[var(--app-muted)]">
          {t(detail)}
        </span>
      </span>
      <ArrowRight
        size={13}
        aria-hidden="true"
        className="shrink-0 text-[var(--app-muted)] transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
      />
    </button>
  );
}

function EmptyState({
  title,
  description,
  minHeight = "min-h-[120px]",
}: {
  title: string;
  description: string;
  minHeight?: string;
}) {
  const t = useTranslate();
  return (
    <div
      className={`grid place-items-center rounded-lg border border-dashed border-[var(--app-line)] px-4 py-5 text-center ${minHeight}`}
    >
      <div className="max-w-[320px]">
        <p className="m-0 text-[12px] font-medium text-[var(--app-text-soft)]">
          {t(title)}
        </p>
        <p className="mb-0 mt-1 text-[11px] leading-relaxed text-[var(--app-muted)]">
          {t(description)}
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Riwayat streak 4 minggu (belum ada hari yang tercatat)              */
/* ------------------------------------------------------------------ */

function StreakGrid({ locale }: { locale: string }) {
  const weekdays = weekdaysFor(locale);
  const cells = Array.from({ length: 28 }, (_, index) => index);

  return (
    <div aria-hidden="true">
      <div className="grid grid-cols-7 gap-1.5">
        {weekdays.map((day) => (
          <span
            key={day}
            className="text-center text-[10px] text-[var(--app-muted)]"
          >
            {day}
          </span>
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1.5">
        {cells.map((cell) => {
          const isToday = cell === cells.length - 1;
          return (
            <span
              key={cell}
              className={`size-8 justify-self-center rounded-full border border-dashed ${
                isToday
                  ? "border-[#78b9bd]"
                  : "border-[var(--app-line-strong)]"
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

export default function Dashboard({ onNavigate }: DashboardProps) {
  const preferences = useAppPreferences();
  const t = useTranslate();
  const { ready: authReady, user } = useAuth();
  const locale = preferences.language === "en" ? "en-US" : "id-ID";
  const weekdays = weekdaysFor(locale);
  const todayStart = useSyncExternalStore(
    subscribeNoop,
    getTodayStart,
    getServerToday,
  );
  const now = todayStart === null ? null : new Date(todayStart);

  const dateLabel = now
    ? new Intl.DateTimeFormat(locale, {
        weekday: "short",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(now)
    : "";

  const [activeSection, setActiveSection] =
    useState<DashboardSectionId>("overview");
  const pageRef = useRef<HTMLDivElement>(null);

  const [summaryState, setSummaryState] = useState<DashboardSummary | null>(null);
  const [tasksState, setTasksState] = useState<TaskItem[]>([]);
  const [approvalsState, setApprovalsState] = useState<ApprovalItem[]>([]);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [backendErrorState, setBackendErrorState] = useState<string | null>(null);
  const [decidingId, setDecidingId] = useState<string | null>(null);

  const summary = user ? summaryState : null;
  const tasks = user ? tasksState : [];
  const approvals = user ? approvalsState : [];
  const backendError = user ? backendErrorState : null;
  const setSummary = setSummaryState;
  const setTasks = setTasksState;
  const setApprovals = setApprovalsState;
  const setBackendError = setBackendErrorState;

  useEffect(() => {
    let cancelled = false;
    fetchBackendHealth()
      .then((h) => {
        if (!cancelled) setHealth(h);
      })
      .catch(() => {
        if (!cancelled) setHealth(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;

    let cancelled = false;
    Promise.all([
      fetchDashboardSummary(),
      listTasks(),
      listApprovals("pending"),
    ])
      .then(([sum, taskRows, pendingRows]) => {
        if (cancelled) return;
        setSummaryState(sum);
        setTasksState(taskRows);
        setApprovalsState(pendingRows);
        setBackendErrorState(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setBackendErrorState(
          err instanceof ApiError
            ? err.message
            : "Gagal memuat ringkasan dari backend.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const handleDecision = async (
    approvalId: string,
    decision: "approve" | "reject",
  ) => {
    if (decidingId) return;
    setDecidingId(approvalId);
    try {
      await decideApproval(approvalId, decision);
      const [sum, taskRows, pendingRows] = await Promise.all([
        fetchDashboardSummary(),
        listTasks(),
        listApprovals("pending"),
      ]);
      setSummary(sum);
      setTasks(taskRows);
      setApprovals(pendingRows);
    } catch (err: unknown) {
      setBackendError(
        err instanceof ApiError
          ? err.message
          : "Gagal memproses persetujuan.",
      );
    } finally {
      setDecidingId(null);
    }
  };

  // Satu bagian tampil pada satu waktu, jadi tidak perlu menggulir halaman
  // panjang berisi semua panel sekaligus.
  const selectSection = (id: DashboardSectionId) => {
    setActiveSection(id);
    pageRef.current?.scrollTo({ top: 0, behavior: "auto" });
  };

  const meta = SECTION_META[activeSection];
  const todayIndex = now ? (now.getDay() + 6) % 7 : -1;

  const kpiValues: Record<string, string> = summary
    ? {
        "Tugas aktif": String(summary.active_tasks),
        "Deadline 7 hari": String(summary.due_in_7_days),
        "Dokumen diproses": String(summary.documents_processed),
        "Menunggu persetujuan": String(summary.pending_approvals),
      }
    : {};

  const statusRowsWithValues = TASK_STATUS_ROWS.map((row) => ({
    ...row,
    value: summary
      ? row.label === "Belum mulai"
        ? summary.status_breakdown.todo ?? 0
        : row.label === "Dikerjakan"
          ? summary.status_breakdown.in_progress ?? 0
          : summary.status_breakdown.done ?? 0
      : undefined,
  }));

  const priorityRowsWithValues = PRIORITY_ROWS.map((row) => ({
    ...row,
    value: summary
      ? row.label === "Tinggi"
        ? summary.priority_breakdown.high ?? 0
        : row.label === "Sedang"
          ? summary.priority_breakdown.medium ?? 0
          : summary.priority_breakdown.low ?? 0
      : undefined,
  }));

  const maxDaily = summary
    ? Math.max(1, ...summary.last_7_days.map((d) => d.completed_count))
    : 1;
  const activeTasks = tasks.filter((item) => item.status !== "done");
  const overdueCount = now
    ? activeTasks.filter(
        (item) => item.due_at && new Date(item.due_at).getTime() < now.getTime(),
      ).length
    : 0;
  const dueTodayCount = now
    ? activeTasks.filter((item) => {
        if (!item.due_at) return false;
        const d = new Date(item.due_at);
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth() &&
          d.getDate() === now.getDate()
        );
      }).length
    : 0;

  const headerStatus = !authReady
    ? t("Memeriksa sesi...")
    : !user
      ? t("Belum masuk")
      : backendError
        ? t("Backend belum terhubung")
        : summary
          ? t("Terhubung ke Supabase")
          : t("Memuat...");

  return (
    <div className="min-h-0 flex-1 overflow-y-auto" ref={pageRef}>
      <div className="mx-auto w-full max-w-[1180px] px-3 py-4 sm:px-5 sm:py-6">
        {/* Header: judul mengikuti bagian yang sedang dibuka */}
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1.5 mt-0 text-[11px] font-medium text-[var(--app-muted)]">
              {t("BrekVerse AI · ruang kerja akademik")}
            </p>
            <h1 className="m-0 text-[24px] font-semibold tracking-[-0.025em] text-[var(--app-text-strong)] sm:text-[28px]">
              {t(meta.title)}
            </h1>
            <p className="mb-0 mt-1.5 text-[12.5px] text-[var(--app-muted)]">
              {t(meta.description)}
              {dateLabel ? ` · ${dateLabel}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {meta.action ? (
              <button
                type="button"
                onClick={() => onNavigate(meta.action!.destination)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--app-line-strong)] px-2.5 text-[11px] font-medium text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text-strong)] ${FOCUS}`}
              >
                {t(meta.action.label)}
                <ArrowRight size={12} aria-hidden="true" />
              </button>
            ) : null}
            <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--app-line)] px-2.5 text-[11px] text-[var(--app-muted)]">
              <CircleHelp size={13} aria-hidden="true" />
              {headerStatus}
            </span>
          </div>
        </header>

        {backendError ? (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-[var(--app-line-strong)] bg-[var(--app-surface)] px-4 py-2.5 text-[12px] text-[var(--app-text-soft)]"
          >
            {t(backendError)}
          </p>
        ) : null}

        <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
          <aside
            aria-label={t("Menu dashboard")}
            className="min-w-0 rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-2 lg:sticky lg:top-4 lg:w-[208px] lg:shrink-0"
          >
            <p className="mb-2 hidden px-2 text-[10px] font-semibold tracking-[0.06em] text-[var(--app-muted)] uppercase lg:block">
              {t("Menu dashboard")}
            </p>
            <nav aria-label={t("Bagian dashboard")}>
              <ul className="m-0 grid list-none grid-cols-2 gap-1 p-0 lg:flex lg:flex-col">
                {DASHBOARD_SECTIONS.map((section) => {
                  const Icon = section.icon;
                  const isActive = activeSection === section.id;
                  return (
                    <li key={section.id} className="min-w-0">
                      <button
                        type="button"
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => selectSection(section.id)}
                        className={`flex w-full shrink-0 items-center gap-2 rounded-lg border-0 px-2.5 py-2 text-left text-[11.5px] transition-colors ${
                          isActive
                            ? "bg-[var(--app-active)] text-[var(--app-text-strong)]"
                            : "bg-transparent text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]"
                        } ${FOCUS}`}
                      >
                        <Icon size={13} aria-hidden="true" />
                        <span className="truncate">{t(section.label)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <p className="mb-0 mt-2 hidden border-t border-[var(--app-line)] px-2 pt-2.5 text-[11px] leading-[1.5] text-[var(--app-muted)] lg:block">
              {t("Satu bagian ditampilkan setiap kali.")}
            </p>
          </aside>

          <main
            key={activeSection}
            className="grid min-w-0 flex-1 gap-4 animate-in fade-in-0 duration-200 motion-reduce:animate-none"
          >
            {/* Ringkasan */}
            {activeSection === "overview" ? (
              <>
                <section
                  aria-labelledby="dashboard-overview-stats"
                  className="flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-end justify-between gap-2 px-1">
                    <div>
                      <h2
                        id="dashboard-overview-stats"
                        className="m-0 text-[13px] font-semibold text-[var(--app-text)]"
                      >
                        {t("Statistik")}
                      </h2>
                      <p className="mb-0 mt-0.5 text-[11.5px] text-[var(--app-muted)]">
                        {t("Angka utama dan tren 7 hari terakhir")}
                      </p>
                    </div>
                    <StatusBadge
                      label={summary ? "Data tersinkron" : "Belum ada data"}
                    />
                  </div>

                  <div
                    role="group"
                    aria-label={t("Ringkasan angka")}
                    className="grid gap-3 sm:grid-cols-2 min-[1150px]:grid-cols-4"
                  >
                    {KPI.map((item) => {
                      const Icon = item.icon;
                      const displayVal = kpiValues[item.label] ?? item.value;
                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => onNavigate(item.destination)}
                          className={`flex min-w-0 flex-col rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4 text-left transition-colors hover:border-[var(--app-line-strong)] hover:bg-[var(--app-hover)] ${FOCUS}`}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="text-[12px] text-[var(--app-muted)]">
                              {t(item.label)}
                            </span>
                            <Icon
                              size={16}
                              strokeWidth={1.8}
                              className="text-[#78b9bd]"
                              aria-hidden="true"
                            />
                          </span>
                          <span className="mt-3 text-[30px] font-semibold leading-none tracking-[-0.03em] text-[var(--app-text-strong)]">
                            {displayVal}
                          </span>
                          <span className="mt-2 truncate text-[11px] text-[var(--app-muted)]">
                            {summary
                              ? t("Data langsung dari Supabase")
                              : t(item.note)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
                    <Panel
                      title="Tren 7 hari"
                      description="Tugas selesai per hari"
                      icon={BarChart3}
                      onNavigate={onNavigate}
                    >
                      <div className="relative h-[130px]">
                        <div className="absolute inset-x-0 top-0 h-px bg-[var(--app-line)]" />
                        <div className="absolute inset-x-0 top-1/3 h-px bg-[var(--app-line)]" />
                        <div className="absolute inset-x-0 top-2/3 h-px bg-[var(--app-line)]" />
                        <div className="absolute inset-x-0 bottom-0 h-px bg-[var(--app-line-strong)]" />
                        {summary ? (
                          <div className="relative z-10 grid h-full grid-cols-7 items-end gap-2 px-2 pb-px pt-2">
                            {summary.last_7_days.map((day) => {
                              const pct =
                                day.completed_count > 0
                                  ? Math.max(
                                      14,
                                      Math.round(
                                        (day.completed_count / maxDaily) * 100,
                                      ),
                                    )
                                  : 4;
                              return (
                                <div
                                  key={day.date}
                                  className="flex h-full items-end justify-center"
                                  title={`${day.date}: ${day.completed_count}`}
                                >
                                  <span
                                    style={{ height: `${pct}%` }}
                                    className={`w-full max-w-[26px] rounded-t-md ${
                                      day.completed_count > 0
                                        ? "bg-[#78b9bd]"
                                        : "bg-[var(--app-line)]"
                                    }`}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="absolute inset-0 grid place-items-center">
                            <span className="rounded-md bg-[var(--app-surface)] px-2 py-1 text-[11px] text-[var(--app-muted)]">
                              {t("Belum ada data tugas")}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-7 text-center text-[10px] text-[var(--app-muted)]">
                        {weekdays.map((day, index) => (
                          <span
                            key={`${day}-${index}`}
                            className={
                              index === todayIndex
                                ? "font-semibold text-[var(--app-text-strong)]"
                                : undefined
                            }
                          >
                            {day}
                          </span>
                        ))}
                      </div>
                      <p className="mb-0 mt-3 flex items-center gap-1.5 text-[10.5px] text-[var(--app-muted)]">
                        <span
                          className="size-2 rounded-full border border-[var(--app-line-strong)]"
                          aria-hidden="true"
                        />
                        {t("Tugas selesai")}
                      </p>
                    </Panel>

                    <Panel
                      title="Komposisi tugas"
                      description="Status pengerjaan dan prioritas"
                      icon={ListChecks}
                      onNavigate={onNavigate}
                    >
                      <p className="m-0 mb-2 text-[10.5px] font-medium tracking-[0.05em] text-[var(--app-muted)] uppercase">
                        {t("Status pengerjaan")}
                      </p>
                      <MetricList rows={statusRowsWithValues} />
                      <p className="mb-2 mt-4 border-t border-[var(--app-line)] pt-3 text-[10.5px] font-medium tracking-[0.05em] text-[var(--app-muted)] uppercase">
                        {t("Prioritas")}
                      </p>
                      <MetricList rows={priorityRowsWithValues} />
                    </Panel>
                  </div>
                </section>

                <div className="grid gap-4 xl:grid-cols-2">
                  <Panel
                    title="Tugas perlu perhatian"
                    description="Daftar prioritas dan deadline"
                    icon={ListChecks}
                    action={{ label: "Lihat semua tugas", destination: "tasks" }}
                    onNavigate={onNavigate}
                  >
                    {activeTasks.length > 0 ? (
                      <ul className="m-0 flex list-none flex-col divide-y divide-[var(--app-line)] p-0">
                        {activeTasks.slice(0, 5).map((task) => (
                          <li
                            key={task.id}
                            className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                          >
                            <span className="min-w-0 truncate text-[12.5px] font-medium text-[var(--app-text)]">
                              {task.title}
                            </span>
                            <span className="shrink-0 text-[11px] text-[var(--app-muted)]">
                              {task.due_at
                                ? new Intl.DateTimeFormat(locale, {
                                    day: "numeric",
                                    month: "short",
                                  }).format(new Date(task.due_at))
                                : task.priority}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <EmptyState
                        title="Belum ada tugas"
                        description={
                          user
                            ? "Semua tugas selesai atau belum ada tugas yang ditambahkan."
                            : "Masuk terlebih dahulu untuk melihat daftar tugas."
                        }
                        minHeight="min-h-[150px]"
                      />
                    )}
                  </Panel>

                  <Panel
                    title="Agenda hari ini"
                    description="Jadwal kuliah dan kegiatan hari ini"
                    icon={CalendarDays}
                    action={{ label: "Buka kalender", destination: "calendar" }}
                    onNavigate={onNavigate}
                  >
                    <EmptyState
                      title="Belum ada agenda"
                      description="Google Calendar belum tersambung, jadi belum ada event."
                      minHeight="min-h-[150px]"
                    />
                  </Panel>
                </div>

                <div className="grid gap-4 xl:grid-cols-2">
                  <Panel
                    title="Status fitur"
                    description="Yang sudah dan belum tersedia di aplikasi"
                    icon={CircleHelp}
                    badge={
                      user && summary
                        ? "Sebagian aktif"
                        : health
                          ? "Backend siap"
                          : "Belum terhubung"
                    }
                    onNavigate={onNavigate}
                  >
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                      {FEATURE_STATUS.map((item) => {
                        let liveDetail = item.detail;
                        let liveStatus = item.status;
                        if (item.label === "Tugas & deadline") {
                          if (user && summary) {
                            liveDetail =
                              "Tersimpan di Supabase melalui FastAPI + RLS.";
                            liveStatus = "Aktif";
                          } else if (health?.supabase_configured) {
                            liveDetail =
                              "Masuk untuk memuat dan menyimpan tugas.";
                            liveStatus = "Perlu masuk";
                          }
                        } else if (item.label === "Dokumen") {
                          if (user && summary) {
                            liveDetail =
                              "Ekstraksi PDF, TXT, MD, dan CSV via PyMuPDF.";
                            liveStatus = "Aktif";
                          } else if (health) {
                            liveDetail = "Masuk untuk mengunggah dokumen.";
                            liveStatus = "Perlu masuk";
                          }
                        } else if (item.label === "Agent & persetujuan") {
                          if (health?.ai_gateway_configured) {
                            liveDetail =
                              "LangGraph + gateway AI siap dengan persetujuan pengguna.";
                            liveStatus = "Aktif";
                          } else if (health) {
                            liveDetail = "Backend berjalan, menunggu API key OpenRouter.";
                            liveStatus = "Menunggu API key";
                          }
                        }
                        return (
                          <InfoRow
                            key={item.label}
                            icon={item.icon}
                            title={item.label}
                            detail={liveDetail}
                            status={liveStatus}
                          />
                        );
                      })}
                    </ul>
                  </Panel>

                  <Panel
                    title="Pintasan"
                    description="Buka bagian yang sudah bisa dipakai"
                    icon={ArrowRight}
                    onNavigate={onNavigate}
                  >
                    <div className="grid gap-2 sm:grid-cols-2">
                      {SHORTCUTS.map((item) => (
                        <QuickLink
                          key={item.label}
                          icon={item.icon}
                          label={item.label}
                          detail={item.detail}
                          onClick={() => onNavigate(item.destination)}
                        />
                      ))}
                    </div>
                  </Panel>
                </div>

                {!summary ? (
                  <p className="m-0 px-1 text-[11px] leading-[1.6] text-[var(--app-muted)]">
                    {t(
                      "Angka di atas akan terisi setelah masuk dan backend terhubung.",
                    )}
                  </p>
                ) : null}
              </>
            ) : null}

            {/* Tugas hari ini */}
            {activeSection === "today" ? (
              <>
                <section
                  aria-label={t("Angka tugas hari ini")}
                  className="grid gap-3 sm:grid-cols-3"
                >
                  <StatTile
                    label="Hari ini"
                    value={summary ? String(dueTodayCount) : "—"}
                    note={
                      summary ? "Tenggat hari ini" : "Belum ada tugas tersimpan"
                    }
                    icon={ListChecks}
                  />
                  <StatTile
                    label="Minggu ini"
                    value={summary ? String(summary.due_in_7_days) : "—"}
                    note={
                      summary ? "Tenggat 7 hari ke depan" : "Menunggu data tugas"
                    }
                    icon={CalendarDays}
                  />
                  <StatTile
                    label="Terlambat"
                    value={summary ? String(overdueCount) : "—"}
                    note={summary ? "Melewati tenggat" : "Menunggu data tugas"}
                    icon={Clock}
                  />
                </section>

                <Panel
                  title="Daftar tugas"
                  description="Prioritas dan deadline terdekat"
                  icon={ListChecks}
                  action={{ label: "Lihat semua tugas", destination: "tasks" }}
                  onNavigate={onNavigate}
                >
                  <div className="overflow-hidden rounded-lg border border-[var(--app-line)]">
                    <div className="hidden grid-cols-[minmax(0,1fr)_140px_110px_100px] gap-3 border-b border-[var(--app-line)] bg-[var(--app-hover)] px-3 py-2 text-[11px] text-[var(--app-muted)] sm:grid">
                      <span>{t("Tugas")}</span>
                      <span>{t("Mata kuliah")}</span>
                      <span>{t("Deadline")}</span>
                      <span>{t("Prioritas")}</span>
                    </div>
                    {activeTasks.length > 0 ? (
                      <ul className="m-0 divide-y divide-[var(--app-line)] p-0 list-none">
                        {activeTasks.slice(0, 8).map((task) => (
                          <li
                            key={task.id}
                            className="grid items-center gap-2 px-3 py-2.5 text-[12px] sm:grid-cols-[minmax(0,1fr)_140px_110px_100px] sm:gap-3"
                          >
                            <span className="truncate font-medium text-[var(--app-text)]">
                              {task.title}
                            </span>
                            <span className="truncate text-[var(--app-muted)]">
                              {task.course || "—"}
                            </span>
                            <span className="text-[var(--app-muted)]">
                              {task.due_at
                                ? new Intl.DateTimeFormat(locale, {
                                    day: "numeric",
                                    month: "short",
                                  }).format(new Date(task.due_at))
                                : "—"}
                            </span>
                            <span className="text-[var(--app-text-soft)] capitalize">
                              {task.priority}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="grid min-h-[180px] place-items-center px-4 py-6 text-center">
                        <div className="max-w-[360px]">
                          <p className="m-0 text-[12px] font-medium text-[var(--app-text-soft)]">
                            {t("Belum ada tugas")}
                          </p>
                          <p className="mb-0 mt-1 text-[11px] leading-relaxed text-[var(--app-muted)]">
                            {t(
                              "Tugas akan tampil di tabel ini setelah penyimpanan terhubung. Kamu bisa minta BrekVerse AI mengambil deadline dari dokumen lewat chat.",
                            )}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </Panel>

                <div className="grid gap-4 xl:grid-cols-2">
                  <Panel
                    title="Sebaran prioritas"
                    description="Jumlah tugas per tingkat prioritas"
                    icon={BarChart3}
                    onNavigate={onNavigate}
                  >
                    <MetricList rows={priorityRowsWithValues} />
                  </Panel>

                  <Panel
                    title="Status pengerjaan"
                    description="Progres tugas saat ini"
                    icon={CheckCircle2}
                    onNavigate={onNavigate}
                  >
                    <MetricList rows={statusRowsWithValues} />
                  </Panel>
                </div>

                <Panel
                  title="Sumber tugas"
                  description="Cara tugas akan masuk ke daftar"
                  icon={FileText}
                  onNavigate={onNavigate}
                >
                  <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-3">
                    {TASK_SOURCES.map((item) => (
                      <li
                        key={item.label}
                        className="rounded-lg border border-[var(--app-line)] px-3 py-3"
                      >
                        <item.icon
                          size={15}
                          strokeWidth={1.8}
                          className="text-[#78b9bd]"
                          aria-hidden="true"
                        />
                        <span className="mt-2 block text-[12px] font-medium text-[var(--app-text)]">
                          {t(item.label)}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-[1.5] text-[var(--app-muted)]">
                          {t(item.detail)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Panel>
              </>
            ) : null}

            {/* Streak belajar */}
            {activeSection === "streak" ? (
              <>
                <section
                  aria-label={t("Angka streak")}
                  className="grid gap-3 sm:grid-cols-3"
                >
                  <StatTile
                    label="Streak saat ini"
                    value={summary ? String(summary.streak_days) : "—"}
                    note={
                      summary
                        ? "Hari berturut-turut selesai tugas"
                        : "Belum ada hari tercatat"
                    }
                    icon={Flame}
                  />
                  <StatTile
                    label="Rekor terbaik"
                    value={summary ? String(summary.streak_days) : "—"}
                    note={
                      summary ? "Streak aktif terukur" : "Belum ada rekor"
                    }
                    icon={CheckCircle2}
                  />
                  <StatTile
                    label="Hari aktif minggu ini"
                    value={
                      summary
                        ? String(
                            summary.last_7_days.filter(
                              (d) => d.completed_count > 0,
                            ).length,
                          )
                        : "—"
                    }
                    note={
                      summary
                        ? "Dari 7 hari terakhir"
                        : "Belum ada hari aktif"
                    }
                    icon={CalendarDays}
                  />
                </section>

                <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
                  <Panel
                    title="Streak saat ini"
                    description="Hari berturut-turut kamu menyelesaikan tugas"
                    icon={Flame}
                    badge={summary ? "Aktif" : "Belum tercatat"}
                    onNavigate={onNavigate}
                  >
                    <div className="flex items-end gap-2">
                      <span className="text-[44px] font-semibold leading-none tracking-[-0.03em] text-[var(--app-text-strong)]">
                        {summary ? summary.streak_days : "—"}
                      </span>
                      <span className="pb-1.5 text-[12px] text-[var(--app-muted)]">
                        {t("hari berturut-turut")}
                      </span>
                    </div>
                    <div className="mt-5 rounded-lg border border-[var(--app-line)] px-4 py-4">
                      <p className="mb-3 mt-0 text-[10.5px] font-medium tracking-[0.05em] text-[var(--app-muted)] uppercase">
                        {t("Empat minggu terakhir")}
                      </p>
                      <StreakGrid locale={locale} />
                    </div>
                    <p className="mb-0 mt-4 text-[11px] leading-relaxed text-[var(--app-muted)]">
                      {t(
                        "Kanan berarti hari ini. Lingkaran kosong berarti belum ada aktivitas yang tercatat.",
                      )}
                    </p>
                  </Panel>

                  <Panel
                    title="Cara menghitung"
                    description="Aturan yang akan berlaku setelah data tersimpan"
                    icon={BookOpen}
                    onNavigate={onNavigate}
                  >
                    <ol className="m-0 flex list-none flex-col gap-3 p-0">
                      {[
                        "Selesaikan minimal satu tugas pada hari itu.",
                        "Hari tanpa tugas selesai memutus streak.",
                        "Rekor terbaik menyimpan angka tertinggi.",
                      ].map((step, index) => (
                        <li key={step} className="flex items-start gap-2.5">
                          <span className="grid size-5 shrink-0 place-items-center rounded-full border border-[var(--app-line-strong)] text-[10px] font-medium text-[var(--app-muted)]">
                            {index + 1}
                          </span>
                          <span className="text-[11.5px] leading-[1.6] text-[var(--app-text-soft)]">
                            {t(step)}
                          </span>
                        </li>
                      ))}
                    </ol>
                    <p className="mb-0 mt-4 border-t border-[var(--app-line)] pt-3 text-[11px] leading-[1.6] text-[var(--app-muted)]">
                      {t(
                        "Streak mulai dihitung setelah tugas dan sesi belajar tersimpan. Rekor terbaik: —",
                      )}
                    </p>
                  </Panel>
                </div>
              </>
            ) : null}

            {/* Aktivitas belajar */}
            {activeSection === "activity" ? (
              <>
                <section
                  aria-label={t("Aktivitas 7 hari")}
                  className="grid gap-3 sm:grid-cols-3"
                >
                  <StatTile
                    label="Tugas selesai"
                    value={summary ? String(summary.completed_tasks) : "—"}
                    note={
                      summary ? "Total tugas berstatus selesai" : "Menunggu data tugas"
                    }
                    icon={CheckCircle2}
                  />
                  <StatTile
                    label="Dokumen diproses"
                    value={summary ? String(summary.documents_processed) : "—"}
                    note={
                      summary
                        ? "PDF & teks siap dirujuk"
                        : "Belum ada sesi tercatat"
                    }
                    icon={BookOpen}
                  />
                  <StatTile
                    label="Rata-rata per hari"
                    value={
                      summary
                        ? (
                            summary.last_7_days.reduce(
                              (acc, item) => acc + item.completed_count,
                              0,
                            ) / 7
                          ).toFixed(1)
                        : "—"
                    }
                    note={
                      summary ? "Rata-rata 7 hari terakhir" : "Belum ada data 7 hari"
                    }
                    icon={BarChart3}
                  />
                </section>

                <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
                  <Panel
                    title="Aktivitas 7 hari"
                    description="Tugas selesai per hari, 7 hari terakhir"
                    icon={BarChart3}
                    onNavigate={onNavigate}
                  >
                    <div className="relative h-[220px]">
                      <div className="absolute inset-x-0 top-0 h-px bg-[var(--app-line)]" />
                      <div className="absolute inset-x-0 top-1/3 h-px bg-[var(--app-line)]" />
                      <div className="absolute inset-x-0 top-2/3 h-px bg-[var(--app-line)]" />
                      <div className="absolute inset-x-0 bottom-0 h-px bg-[var(--app-line-strong)]" />
                      {summary ? (
                        <div className="relative z-10 grid h-full grid-cols-7 items-end gap-3 px-2 pb-px pt-3">
                          {summary.last_7_days.map((day) => {
                            const pct =
                              day.completed_count > 0
                                ? Math.max(
                                    10,
                                    Math.round(
                                      (day.completed_count / maxDaily) * 100,
                                    ),
                                  )
                                : 3;
                            return (
                              <div
                                key={day.date}
                                className="flex h-full flex-col items-center justify-end gap-1"
                              >
                                <span className="text-[10px] text-[var(--app-muted)] tabular-nums">
                                  {day.completed_count}
                                </span>
                                <span
                                  style={{ height: `${pct}%` }}
                                  className={`w-full max-w-[30px] rounded-t-md ${
                                    day.completed_count > 0
                                      ? "bg-[#78b9bd]"
                                      : "bg-[var(--app-line)]"
                                  }`}
                                />
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="absolute inset-0 grid place-items-center">
                          <span className="rounded-md bg-[var(--app-surface)] px-2 py-1 text-[11px] text-[var(--app-muted)]">
                            {t("Grafik terisi setelah ada tugas selesai")}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="mt-2 grid grid-cols-7 text-center text-[10px] text-[var(--app-muted)]">
                      {weekdays.map((d, i) => (
                        <span
                          key={`${d}-${i}`}
                          className={
                            i === todayIndex
                              ? "font-semibold text-[var(--app-text-strong)]"
                              : undefined
                          }
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </Panel>

                  <Panel
                    title="Rincian minggu ini"
                    description="Angka akan terisi setelah aktivitas tercatat."
                    icon={Clock}
                    onNavigate={onNavigate}
                  >
                    <MetricList rows={ACTIVITY_SUMMARY} />
                  </Panel>
                </div>

                <div className="grid gap-4 xl:grid-cols-2">
                  <Panel
                    title="Distribusi jenis aktivitas"
                    description="Tugas, dokumen, dan percakapan"
                    icon={BarChart3}
                    onNavigate={onNavigate}
                  >
                    <MetricList rows={ACTIVITY_TYPES} />
                  </Panel>

                  <Panel
                    title="Aktivitas per mata kuliah"
                    description="Rincian setelah tugas tersimpan"
                    icon={BookOpen}
                    onNavigate={onNavigate}
                  >
                    <EmptyState
                      title="Belum ada mata kuliah tersimpan."
                      description="Mata kuliah akan muncul dari tugas yang kamu simpan."
                      minHeight="min-h-[150px]"
                    />
                  </Panel>
                </div>
              </>
            ) : null}

            {/* Alur agent */}
            {activeSection === "agent" ? (
              <>
                <Panel
                  title="Alur kerja AI agent"
                  description={
                    health
                      ? "Enam tahap orkestrasi LangGraph di backend."
                      : "Rangkaian tahap yang direncanakan; backend belum terhubung."
                  }
                  icon={Workflow}
                  badge={health ? "Siap" : "Backend belum terhubung"}
                  onNavigate={onNavigate}
                >
                  <ol className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 min-[1150px]:grid-cols-6">
                    {AGENT_STEPS.map((step, i) => (
                      <li
                        key={step.label}
                        className="rounded-lg border border-[var(--app-line)] px-3 py-2.5"
                      >
                        <span className="grid size-5 place-items-center rounded-full border border-[var(--app-line-strong)] text-[10px] font-medium text-[var(--app-muted)]">
                          {i + 1}
                        </span>
                        <span className="mt-2 block text-[12.5px] font-medium text-[var(--app-text)]">
                          {t(step.label)}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-[var(--app-muted)]">
                          {t(step.description)}
                        </span>
                      </li>
                    ))}
                  </ol>
                </Panel>

                <div className="grid gap-4 xl:grid-cols-2">
                  <Panel
                    title="Status layanan"
                    description="Komponen yang dibutuhkan agent"
                    icon={Bot}
                    onNavigate={onNavigate}
                  >
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                      {AGENT_STATUS.map((item) => {
                        const liveStatus =
                          item.label === "Backend agent" && health
                            ? "Berjalan"
                            : item.label === "Gateway AI (NineRouter / OpenRouter)" && health
                              ? health.ai_gateway_configured
                                ? "Terkonfigurasi"
                                : "Menunggu API key"
                              : item.status;
                        return (
                          <InfoRow
                            key={item.label}
                            icon={item.icon}
                            title={item.label}
                            detail={item.detail}
                            status={liveStatus}
                          />
                        );
                      })}
                    </ul>
                  </Panel>

                  <Panel
                    title="Persetujuan manusia"
                    description="Tindakan yang selalu minta izin"
                    icon={ShieldCheck}
                    onNavigate={onNavigate}
                  >
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                      {APPROVAL_ACTIONS.map((item) => (
                        <li
                          key={item.label}
                          className="flex items-start gap-2.5 rounded-lg border border-[var(--app-line)] px-3 py-2.5"
                        >
                          <ShieldCheck
                            size={14}
                            strokeWidth={1.8}
                            className="mt-0.5 shrink-0 text-[var(--app-muted)]"
                            aria-hidden="true"
                          />
                          <span className="min-w-0">
                            <span className="block text-[12.5px] font-medium text-[var(--app-text)]">
                              {t(item.label)}
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-[1.5] text-[var(--app-muted)]">
                              {t(item.detail)}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mb-0 mt-3 border-t border-[var(--app-line)] pt-3 text-[11px] leading-[1.6] text-[var(--app-muted)]">
                      {t(
                        "Persetujuan diminta saat tindakan dijalankan, bukan disimpan sebagai izin permanen.",
                      )}
                    </p>
                  </Panel>
                </div>

                <div className="grid gap-4 xl:grid-cols-2">
                  <Panel
                    title="Menunggu persetujuan"
                    description="Tindakan yang perlu kamu setujui"
                    icon={ShieldCheck}
                    onNavigate={onNavigate}
                  >
                    {approvals.length > 0 ? (
                      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                        {approvals.map((item) => (
                          <li
                            key={item.id}
                            className="rounded-lg border border-[var(--app-line-strong)] p-3"
                          >
                            <p className="m-0 text-[12.5px] font-medium text-[var(--app-text)]">
                              {item.summary}
                            </p>
                            <p className="mb-0 mt-1 text-[11px] text-[var(--app-muted)]">
                              Tool: {item.tool_name}
                            </p>
                            <div className="mt-2.5 flex gap-2">
                              <button
                                type="button"
                                disabled={decidingId === item.id}
                                onClick={() =>
                                  void handleDecision(item.id, "approve")
                                }
                                className="inline-flex h-8 cursor-pointer items-center rounded-lg bg-[var(--app-contrast)] px-3 text-[11.5px] font-medium text-[var(--app-contrast-text)] transition-opacity hover:opacity-90 disabled:opacity-60"
                              >
                                {t("Setujui")}
                              </button>
                              <button
                                type="button"
                                disabled={decidingId === item.id}
                                onClick={() =>
                                  void handleDecision(item.id, "reject")
                                }
                                className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-[var(--app-line-strong)] px-3 text-[11.5px] text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] disabled:opacity-60"
                              >
                                {t("Tolak")}
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <EmptyState
                        title="Tidak ada tindakan menunggu persetujuan"
                        description="Agent selalu minta izinmu sebelum mengubah data, mengirim pesan, atau membuat event di layanan luar."
                        minHeight="min-h-[150px]"
                      />
                    )}
                  </Panel>

                  <Panel
                    title="Permintaan terakhir"
                    description="Riwayat eksekusi agent"
                    icon={Bot}
                    action={{ label: "Buka chat", destination: "chat" }}
                    onNavigate={onNavigate}
                  >
                    <EmptyState
                      title="Belum ada permintaan yang dijalankan."
                      description="Riwayat eksekusi akan muncul setelah backend agent terhubung."
                      minHeight="min-h-[150px]"
                    />
                  </Panel>
                </div>

                <Panel
                  title="Yang bisa diminta sekarang"
                  description="Contoh permintaan untuk dikirim lewat chat"
                  icon={MessageSquare}
                  onNavigate={onNavigate}
                >
                  <div className="grid gap-2 sm:grid-cols-3">
                    {AGENT_CAPABILITIES.map((item) => (
                      <QuickLink
                        key={item.label}
                        icon={item.icon}
                        label={item.label}
                        detail={item.detail}
                        onClick={() => onNavigate("chat")}
                      />
                    ))}
                  </div>
                </Panel>
              </>
            ) : null}

            {/* Aktivitas terbaru */}
            {activeSection === "recent" ? (
              <>
                <Panel
                  title="Riwayat aktivitas"
                  description="Perubahan dan pekerjaan terakhir"
                  icon={Bell}
                  action={{ label: "Mulai dari chat", destination: "chat" }}
                  onNavigate={onNavigate}
                >
                  {summary && summary.recent_activities.length > 0 ? (
                    <ul className="m-0 flex list-none flex-col divide-y divide-[var(--app-line)] p-0">
                      {summary.recent_activities.map((act) => (
                        <li
                          key={act.id}
                          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <span className="min-w-0 text-[12px] text-[var(--app-text)]">
                            {act.summary}
                          </span>
                          <span className="shrink-0 text-[11px] text-[var(--app-muted)]">
                            {new Intl.DateTimeFormat(locale, {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            }).format(new Date(act.created_at))}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <EmptyState
                      title="Belum ada aktivitas"
                      description={
                        user
                          ? "Belum ada aktivitas yang tercatat di akunmu."
                          : "Riwayat aktivitas belum tersedia karena kamu belum masuk."
                      }
                      minHeight="min-h-[180px]"
                    />
                  )}
                </Panel>

                <section
                  aria-label={t("Kategori aktivitas")}
                  className="grid gap-3 sm:grid-cols-2"
                >
                  {RECENT_CATEGORIES.map((item) => {
                    const Icon = item.icon;
                    let liveDetail = item.detail;
                    if (user && summary) {
                      if (item.label === "Chat") {
                        liveDetail =
                          "Percakapan terhubung ke LangGraph & OpenRouter.";
                      } else if (item.label === "Dokumen") {
                        liveDetail = `${summary.documents_processed} ${t("dokumen diproses")}.`;
                      } else if (item.label === "Eksekusi agent") {
                        liveDetail =
                          summary.pending_approvals > 0
                            ? `${summary.pending_approvals} ${t("menunggu persetujuan")}.`
                            : "Tindakan sensitif selalu meminta persetujuanmu.";
                      }
                    }
                    return (
                      <div
                        key={item.label}
                        className="flex min-w-0 flex-col rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4"
                      >
                        <span className="flex items-center gap-2">
                          <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-[var(--app-hover)] text-[var(--app-text-soft)]">
                            <Icon
                              size={14}
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          </span>
                          <span className="text-[12.5px] font-medium text-[var(--app-text)]">
                            {t(item.label)}
                          </span>
                        </span>
                        <p className="mb-0 mt-2 flex-1 text-[11px] leading-[1.5] text-[var(--app-muted)]">
                          {item.label === "Dokumen" || item.label === "Eksekusi agent"
                            ? liveDetail
                            : t(liveDetail)}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            item.section
                              ? selectSection(item.section)
                              : onNavigate(item.destination)
                          }
                          className={`mt-3 inline-flex min-h-8 items-center gap-1.5 self-start rounded-lg border border-[var(--app-line)] px-2.5 text-[11px] font-medium text-[var(--app-text-soft)] transition-colors hover:border-[var(--app-line-strong)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text-strong)] ${FOCUS}`}
                        >
                          {t(item.action)}
                          <ArrowRight size={12} aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </section>

                <Panel
                  title="Kebijakan riwayat"
                  description="Bagaimana aktivitas akan disimpan"
                  icon={ShieldCheck}
                  onNavigate={onNavigate}
                >
                  <ul className="m-0 flex list-none flex-col gap-2 p-0">
                    {HISTORY_NOTES.map((note) => (
                      <li
                        key={note}
                        className="flex items-start gap-2.5 rounded-lg border border-[var(--app-line)] px-3 py-2.5 text-[11px] leading-[1.6] text-[var(--app-muted)]"
                      >
                        <CheckCircle2
                          size={13}
                          strokeWidth={1.8}
                          className="mt-0.5 shrink-0 text-[var(--app-text-soft)]"
                          aria-hidden="true"
                        />
                        <span>{t(note)}</span>
                      </li>
                    ))}
                  </ul>
                </Panel>
              </>
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
}
