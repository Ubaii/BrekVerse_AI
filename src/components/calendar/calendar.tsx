"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  CircleHelp,
  Clock3,
  ListChecks,
  Pencil,
  Plug,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  ApiError,
  createCalendarEvent,
  deleteCalendarEvent,
  listCalendarEvents,
  updateCalendarEvent,
  type CalendarEventItem,
} from "../../lib/api/backend";
import { useAppPreferences } from "../../lib/preferences";
import { useTranslate } from "../../lib/i18n";

const VIEW_OPTIONS = [
  { value: "month", label: "Bulan" },
  { value: "week", label: "Minggu" },
  { value: "day", label: "Hari" },
] as const;

type CalendarView = (typeof VIEW_OPTIONS)[number]["value"];
const AGENDA_VIEWS: { value: CalendarView; label: string }[] = [
  { value: "day", label: "Hari ini" },
  { value: "week", label: "Minggu" },
  { value: "month", label: "Bulan" },
];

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

function dateKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatLongDate(date: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

const EVENT_DOT_TONES = [
  "bg-sky-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
] as const;

const EVENT_BORDER_TONES = [
  "border-l-sky-500",
  "border-l-emerald-500",
  "border-l-amber-500",
  "border-l-rose-500",
] as const;

/** Warna aksen yang konsisten untuk tiap agenda berdasarkan id-nya. */
function eventTone(item: CalendarEventItem): { dot: string; border: string } {
  const key = item.id || item.title;
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0;
  }
  const toneIndex = hash % EVENT_DOT_TONES.length;
  return {
    dot: EVENT_DOT_TONES[toneIndex],
    border: EVENT_BORDER_TONES[toneIndex],
  };
}

function overlaps(item: CalendarEventItem, start: Date, end: Date): boolean {
  const itemStart = new Date(item.starts_at);
  const itemEnd = new Date(item.ends_at);
  if (Number.isNaN(itemStart.getTime())) return false;
  const effectiveEnd = Number.isNaN(itemEnd.getTime()) ? itemStart : itemEnd;
  return effectiveEnd.getTime() > start.getTime() && itemStart.getTime() < end.getTime();
}

type CalendarProps = {
  onNavigate: (id: string) => void;
};

export default function Calendar({ onNavigate }: CalendarProps) {
  const preferences = useAppPreferences();
  const t = useTranslate();
  const { ready: authReady, user } = useAuth();
  const locale = preferences.language === "en" ? "en-US" : "id-ID";
  const todaySnapshot = useSyncExternalStore(
    subscribeToToday,
    getTodaySnapshot,
    () => "",
  );
  const [yearText, monthText, dayText] = todaySnapshot.split("-");
  const today = todaySnapshot
    ? {
        year: Number(yearText),
        month: Number(monthText),
        day: Number(dayText),
      }
    : null;
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [view, setView] = useState<CalendarView>("month");

  const [eventsState, setEventsState] = useState<CalendarEventItem[]>([]);
  const [settledUserId, setSettledUserId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorState, setErrorState] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newTime, setNewTime] = useState("09:00");
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [editingTime, setEditingTime] = useState("09:00");

  const events = user ? eventsState : [];
  const error = user ? errorState : null;
  const loading = Boolean(authReady && user && settledUserId !== user.id);
  const setEvents = setEventsState;
  const setError = setErrorState;

  useEffect(() => {
    if (!authReady || !user) return;

    let cancelled = false;
    const currentUserId = user.id;

    listCalendarEvents()
      .then((rows) => {
        if (!cancelled) {
          setEventsState(rows);
          setErrorState(null);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setErrorState(
          err instanceof ApiError
            ? err.message
            : "Gagal memuat agenda kalender.",
        );
      })
      .finally(() => {
        if (!cancelled) setSettledUserId(currentUserId);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const visibleMonth = today
    ? new Date(today.year, today.month + monthOffset, 1)
    : null;
  const daysInMonth = visibleMonth
    ? new Date(
        visibleMonth.getFullYear(),
        visibleMonth.getMonth() + 1,
        0,
      ).getDate()
    : 0;
  const selected =
    selectedDay ?? (monthOffset === 0 ? today?.day ?? null : null);
  const selectedDate =
    visibleMonth && selected
      ? new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), selected)
      : null;
  const monthLabel = visibleMonth
    ? new Intl.DateTimeFormat(locale, {
        month: "long",
        year: "numeric",
      }).format(visibleMonth)
    : t("Memuat kalender...");
  const weekdays = Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(locale, { weekday: "short" }).format(
      // 6 Januari 2025 adalah hari Senin; minggu dimulai Senin.
      new Date(2025, 0, 6 + index),
    ),
  );

  const selectDate = (date: Date) => {
    if (!today) return;
    setMonthOffset(
      (date.getFullYear() - today.year) * 12 + date.getMonth() - today.month,
    );
    setSelectedDay(date.getDate());
  };

  const changeMonth = (amount: number) => {
    setMonthOffset((current) => current + amount);
    setSelectedDay(null);
  };

  const goToToday = () => {
    setMonthOffset(0);
    setSelectedDay(today?.day ?? null);
    setView("day");
  };

  const eventsByDay = new Map<string, CalendarEventItem[]>();
  events.forEach((item) => {
    const key = dateKey(new Date(item.starts_at));
    const current = eventsByDay.get(key) ?? [];
    current.push(item);
    eventsByDay.set(key, current);
  });

  const selectedDayEvents = selectedDate
    ? eventsByDay.get(dateKey(selectedDate)) ?? []
    : [];

  const handleAddEvent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !selectedDate || saving) return;

    const cleanedTitle = newTitle.trim();
    if (!cleanedTitle) return;

    const [hourStr, minuteStr] = newTime.split(":");
    const start = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      Number(hourStr) || 9,
      Number(minuteStr) || 0,
      0,
    );
    const end = new Date(start.getTime() + 60 * 60 * 1000);

    setSaving(true);
    setError(null);
    try {
      const created = await createCalendarEvent({
        title: cleanedTitle,
        starts_at: start.toISOString(),
        ends_at: end.toISOString(),
      });
      setEvents((prev) =>
        [...prev, created].sort((a, b) =>
          a.starts_at.localeCompare(b.starts_at),
        ),
      );
      setNewTitle("");
    } catch (err: unknown) {
      setError(
        err instanceof ApiError ? err.message : "Gagal menyimpan agenda.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!user || saving) return;
    setSaving(true);
    setError(null);
    try {
      await deleteCalendarEvent(eventId);
      setEvents((prev) => prev.filter((item) => item.id !== eventId));
    } catch (err: unknown) {
      setError(
        err instanceof ApiError ? err.message : "Gagal menghapus agenda.",
      );
    } finally {
      setSaving(false);
    }
  };

  const startEditingEvent = (item: CalendarEventItem) => {
    const startsAt = new Date(item.starts_at);
    setEditingEventId(item.id);
    setEditingTitle(item.title);
    setEditingTime(
      `${String(startsAt.getHours()).padStart(2, "0")}:${String(
        startsAt.getMinutes(),
      ).padStart(2, "0")}`,
    );
  };

  const handleUpdateEvent = async (
    event: FormEvent<HTMLFormElement>,
    item: CalendarEventItem,
  ) => {
    event.preventDefault();
    if (!user || saving) return;

    const cleanedTitle = editingTitle.trim();
    if (!cleanedTitle) {
      setError("Judul agenda tidak boleh kosong.");
      return;
    }
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(editingTime)) {
      setError("Waktu mulai tidak valid.");
      return;
    }

    const [hour, minute] = editingTime.split(":").map(Number);
    const originalStart = new Date(item.starts_at);
    const originalEnd = new Date(item.ends_at);
    const startsAt = new Date(originalStart);
    startsAt.setHours(hour, minute, 0, 0);
    const duration = Math.max(0, originalEnd.getTime() - originalStart.getTime());
    const endsAt = new Date(startsAt.getTime() + duration);

    setSaving(true);
    setError(null);
    try {
      const updated = await updateCalendarEvent(item.id, {
        title: cleanedTitle,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
      });
      setEvents((prev) =>
        prev.map((current) => (current.id === updated.id ? updated : current)),
      );
      setEditingEventId(null);
    } catch (err: unknown) {
      setError(
        err instanceof ApiError ? err.message : "Gagal memperbarui agenda.",
      );
    } finally {
      setSaving(false);
    }
  };

  const monthDays = visibleMonth
    ? (() => {
        const firstWeekday = (visibleMonth.getDay() + 6) % 7; // Senin = 0
        const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
        const gridStart = new Date(
          visibleMonth.getFullYear(),
          visibleMonth.getMonth(),
          1 - firstWeekday,
        );
        return Array.from(
          { length: totalCells },
          (_, index) =>
            new Date(
              gridStart.getFullYear(),
              gridStart.getMonth(),
              gridStart.getDate() + index,
            ),
        );
      })()
    : [];

  const weekDays = selectedDate
    ? (() => {
        const mondayOffset = (selectedDate.getDay() + 6) % 7;
        const monday = new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth(),
          selectedDate.getDate() - mondayOffset,
        );
        return Array.from(
          { length: 7 },
          (_, index) =>
            new Date(
              monday.getFullYear(),
              monday.getMonth(),
              monday.getDate() + index,
            ),
        );
      })()
    : [];

  const statusBadge = !authReady
    ? t("Memeriksa sesi...")
    : !user
      ? t("Belum masuk")
      : error
        ? t("Backend belum terhubung")
        : t("Terhubung ke Supabase");

  const todayStart = today
    ? new Date(today.year, today.month, today.day, 0, 0, 0, 0)
    : null;
  const todayEnd = todayStart
    ? new Date(todayStart.getTime() + 24 * 60 * 60 * 1000)
    : null;
  const weekStart = todayStart ? new Date(todayStart) : null;
  if (weekStart) {
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  }
  const weekEnd = weekStart ? new Date(weekStart) : null;
  if (weekEnd) {
    weekEnd.setDate(weekEnd.getDate() + 7);
  }
  const todayStartMs = todayStart ? todayStart.getTime() : null;

  const todayEvents =
    todayStart && todayEnd
      ? events
          .filter((item) => overlaps(item, todayStart, todayEnd))
          .sort((left, right) => left.starts_at.localeCompare(right.starts_at))
      : [];
  const weekEvents =
    weekStart && weekEnd
      ? events.filter((item) => overlaps(item, weekStart, weekEnd))
      : [];
  const monthEventsCount = visibleMonth
    ? events.filter((item) => {
        const start = new Date(item.starts_at);
        return (
          !Number.isNaN(start.getTime()) &&
          start.getFullYear() === visibleMonth.getFullYear() &&
          start.getMonth() === visibleMonth.getMonth()
        );
      }).length
    : 0;
  const upcomingList =
    todayStartMs === null
      ? []
      : [...events]
          .filter((item) => {
            const start = new Date(item.starts_at);
            const end = new Date(item.ends_at);
            if (Number.isNaN(start.getTime())) return false;
            const effectiveEnd = Number.isNaN(end.getTime()) ? start : end;
            return effectiveEnd.getTime() >= todayStartMs;
          })
          .sort((left, right) =>
            left.starts_at.localeCompare(right.starts_at),
          );
  const nextEvent = upcomingList[0];
  const nextEventDate = nextEvent ? new Date(nextEvent.starts_at) : null;
  const showAgendaData = Boolean(user && !error);
  const waitingNote = showAgendaData
    ? t("Menunggu data agenda")
    : authReady
      ? t("Masuk untuk melihat agenda")
      : t("Menunggu data agenda");
  const calendarMetrics = [
    {
      label: "Agenda hari ini",
      value: showAgendaData ? String(todayEvents.length) : "—",
      note: today
        ? formatLongDate(
            new Date(today.year, today.month, today.day),
            locale,
          )
        : t("Menunggu data agenda"),
      icon: CalendarClock,
    },
    {
      label: "Agenda minggu ini",
      value: showAgendaData ? String(weekEvents.length) : "—",
      note: showAgendaData
        ? `${monthEventsCount} ${t("agenda bulan ini")}`
        : waitingNote,
      icon: CalendarRange,
    },
    {
      label: "Agenda berikutnya",
      value:
        showAgendaData && nextEventDate
          ? new Intl.DateTimeFormat(locale, {
              day: "numeric",
              month: "short",
            }).format(nextEventDate)
          : "—",
      note:
        showAgendaData && nextEvent && nextEventDate
          ? `${nextEvent.title} · ${new Intl.DateTimeFormat(locale, {
              hour: "2-digit",
              minute: "2-digit",
            }).format(nextEventDate)}`
          : showAgendaData
            ? t("Belum ada agenda mendatang")
            : waitingNote,
      icon: Clock3,
    },
  ];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1480px] px-3 py-4 sm:px-5 sm:py-6">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] text-[var(--app-text-soft)] sm:size-12">
              <CalendarDays size={20} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div>
              <p className="mb-1 text-[10.5px] font-medium tracking-[0.09em] text-[var(--app-muted)] uppercase">
                {t("Ruang kerja akademik")}
              </p>
              <h1 className="m-0 text-[24px] font-semibold tracking-[-0.025em] text-[var(--app-text-strong)] sm:text-[28px]">
                {t("Kalender")}
              </h1>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--app-line)] bg-[var(--app-hover)] px-3 py-1.5 text-[11px] text-[var(--app-muted)]">
            <CircleHelp size={13} aria-hidden="true" />
            {statusBadge}
          </span>
        </header>

        <section
          aria-label={t("Ringkasan kalender")}
          className="mb-4 grid gap-3 sm:grid-cols-3"
        >
          {calendarMetrics.map(({ label, value, note, icon: Icon }, index) => (
            <article
              key={label}
              className="app-rise group relative overflow-hidden rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4 transition-colors duration-200 hover:border-[var(--app-line-strong)]"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="m-0 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--app-muted)]">
                  {t(label)}
                </p>
                <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-[var(--app-line)] bg-[var(--app-hover)] text-[var(--app-text-soft)] transition-transform duration-200 group-hover:scale-105">
                  <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
                </span>
              </div>
              <p className="mb-0 mt-2 text-[26px] font-semibold leading-none tracking-[-0.02em] text-[var(--app-text-strong)]">
                {value}
              </p>
              <p className="mb-0 mt-2 truncate text-[10.5px] text-[var(--app-muted)]">
                {note}
              </p>
            </article>
          ))}
        </section>

        {error ? (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-[var(--app-line-strong)] bg-[var(--app-surface)] px-4 py-2.5 text-[12px] text-[var(--app-text-soft)]"
          >
            {t(error)}
          </p>
        ) : null}

        <div className="grid items-start gap-4 min-[1080px]:grid-cols-[minmax(0,1fr)_300px]">
          <section className="app-rise min-w-0 overflow-hidden rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--app-line)] px-3 py-3.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--app-hover)] text-[var(--app-text-soft)]">
                  <CalendarDays size={16} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="m-0 truncate text-[14px] font-semibold capitalize text-[var(--app-text)] sm:text-[15px]">
                    {monthLabel}
                  </h2>
                  <p className="mb-0 mt-0.5 text-[10.5px] text-[var(--app-muted)]">
                    {selectedDate
                      ? formatLongDate(selectedDate, locale)
                      : t("Pilih tanggal")}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="flex items-center rounded-lg border border-[var(--app-line)] p-0.5"
                  aria-label={t("Tampilan kalender")}
                >
                  {VIEW_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={view === option.value}
                      onClick={() => setView(option.value)}
                      className={`min-h-8 cursor-pointer rounded-md px-2.5 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] ${
                        view === option.value
                          ? "bg-[var(--app-active)] font-medium text-[var(--app-text)]"
                          : "text-[var(--app-muted)] hover:text-[var(--app-text)]"
                      }`}
                    >
                      {t(option.label)}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={goToToday}
                  disabled={!today}
                  className="min-h-9 cursor-pointer rounded-lg border border-[var(--app-line)] px-3 text-[11.5px] font-medium text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:opacity-50"
                >
                  {t("Hari ini")}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between border-b border-[var(--app-line)] px-3 py-2 sm:px-5">
              <button
                type="button"
                aria-label={t("Periode sebelumnya")}
                onClick={() =>
                  view === "month"
                    ? changeMonth(-1)
                    : selectedDate
                      ? selectDate(
                          new Date(
                            selectedDate.getFullYear(),
                            selectedDate.getMonth(),
                            selectedDate.getDate() -
                              (view === "week" ? 7 : 1),
                          ),
                        )
                      : undefined
                }
                disabled={!visibleMonth}
                className="grid size-8 cursor-pointer place-items-center rounded-lg text-[var(--app-muted)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:opacity-50"
              >
                <ArrowLeft size={15} aria-hidden="true" />
              </button>
              <span className="text-[11px] text-[var(--app-muted)]">
                {view === "month"
                  ? t("Tampilan bulanan")
                  : view === "week"
                    ? t("Tampilan mingguan")
                    : t("Tampilan harian")}
              </span>
              <button
                type="button"
                aria-label={t("Periode berikutnya")}
                onClick={() =>
                  view === "month"
                    ? changeMonth(1)
                    : selectedDate
                      ? selectDate(
                          new Date(
                            selectedDate.getFullYear(),
                            selectedDate.getMonth(),
                            selectedDate.getDate() +
                              (view === "week" ? 7 : 1),
                          ),
                        )
                      : undefined
                }
                disabled={!visibleMonth}
                className="grid size-8 cursor-pointer place-items-center rounded-lg text-[var(--app-muted)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:opacity-50"
              >
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>

            {!visibleMonth ? (
              <div className="grid min-h-[360px] place-items-center text-[12px] text-[var(--app-muted)]">
                {t("Memuat tanggal perangkat...")}
              </div>
            ) : view === "month" ? (
              <div className="p-2.5 sm:p-4">
                <div className="mb-2 grid grid-cols-7 rounded-xl bg-[var(--app-bg)] px-1 py-1">
                  {weekdays.map((day) => (
                    <span
                      key={day}
                      className="py-1.5 text-center text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[var(--app-muted)] sm:text-[10px]"
                    >
                      {day}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                  {monthDays.map((date) => {
                    const isCurrentMonth =
                      date.getMonth() === visibleMonth.getMonth();
                    const isToday =
                      today !== null &&
                      date.getFullYear() === today.year &&
                      date.getMonth() === today.month &&
                      date.getDate() === today.day;
                    const isSelected =
                      selectedDate !== null &&
                      dateKey(date) === dateKey(selectedDate);
                    const dayEvents = eventsByDay.get(dateKey(date)) ?? [];
                    return (
                      <button
                        key={dateKey(date)}
                        type="button"
                        aria-label={`${t("Pilih")} ${formatLongDate(date, locale)}${
                          dayEvents.length > 0
                            ? `, ${dayEvents.length} ${t("agenda")}`
                            : ""
                        }`}
                        aria-pressed={isSelected}
                        onClick={() => selectDate(date)}
                        className={`group flex min-h-[58px] min-w-0 cursor-pointer flex-col items-start rounded-lg border p-1.5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--app-line-strong)] hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--app-ring)] sm:min-h-[96px] sm:rounded-xl sm:p-2 ${
                          isSelected
                            ? "border-[var(--app-line-strong)] bg-[var(--app-hover)] ring-1 ring-[var(--app-contrast)]/20"
                            : isToday
                              ? "border-[var(--app-line-strong)] bg-[var(--app-bg)]"
                              : "border-[var(--app-line)] bg-[var(--app-bg)]/40"
                        } ${!isCurrentMonth ? "opacity-40" : ""}`}
                      >
                        <span
                          className={`grid size-6 place-items-center rounded-md text-[10.5px] transition-colors sm:size-7 sm:text-[12px] ${
                            isToday
                              ? "bg-[var(--app-contrast)] font-semibold text-[var(--app-contrast-text)]"
                              : isSelected
                                ? "bg-[var(--app-active)] font-semibold text-[var(--app-text)]"
                                : "text-[var(--app-text-soft)] group-hover:text-[var(--app-text)]"
                          }`}
                        >
                          {date.getDate()}
                        </span>
                        {dayEvents.length > 0 ? (
                          <span className="mt-auto flex w-full min-w-0 flex-col gap-0.5 pt-1.5">
                            <span className="flex items-center gap-0.5 sm:hidden">
                              {dayEvents.slice(0, 3).map((item) => (
                                <span
                                  key={item.id}
                                  className={`size-1.5 rounded-full ${eventTone(item).dot}`}
                                />
                              ))}
                              {dayEvents.length > 3 ? (
                                <span className="ml-0.5 text-[8.5px] leading-none text-[var(--app-muted)]">
                                  +{dayEvents.length - 3}
                                </span>
                              ) : null}
                            </span>
                            <span className="hidden w-full flex-col gap-0.5 sm:flex">
                              {dayEvents.slice(0, 2).map((item) => (
                                <span
                                  key={item.id}
                                  className="flex w-full items-center gap-1 truncate text-[9.5px] leading-tight text-[var(--app-text-soft)]"
                                >
                                  <span
                                    className={`size-1.5 shrink-0 rounded-full ${eventTone(item).dot}`}
                                  />
                                  <span className="truncate">{item.title}</span>
                                </span>
                              ))}
                              {dayEvents.length > 2 ? (
                                <span className="pl-2.5 text-[9px] leading-tight text-[var(--app-muted)]">
                                  +{dayEvents.length - 2} {t("agenda")}
                                </span>
                              ) : null}
                            </span>
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : view === "week" ? (
              <div className="p-3 sm:p-4">
                <p className="mb-3 px-1 text-[10.5px] font-medium text-[var(--app-muted)]">
                  {new Intl.DateTimeFormat(locale, {
                    day: "numeric",
                    month: "short",
                  }).format(weekDays[0])}{" "}
                  –{" "}
                  {new Intl.DateTimeFormat(locale, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  }).format(weekDays[weekDays.length - 1])}
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3 min-[1080px]:grid-cols-7">
                  {weekDays.map((date) => {
                    const isSelected =
                      selectedDate !== null &&
                      dateKey(date) === dateKey(selectedDate);
                    const isToday =
                      today !== null &&
                      date.getFullYear() === today.year &&
                      date.getMonth() === today.month &&
                      date.getDate() === today.day;
                    const dayEvents = (eventsByDay.get(dateKey(date)) ?? [])
                      .slice()
                      .sort((left, right) =>
                        left.starts_at.localeCompare(right.starts_at),
                      );
                    return (
                      <button
                        key={dateKey(date)}
                        type="button"
                        aria-label={`${t("Pilih")} ${formatLongDate(date, locale)}`}
                        aria-pressed={isSelected}
                        onClick={() => selectDate(date)}
                        className={`flex min-h-[128px] cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--app-line-strong)] hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] ${
                          isSelected
                            ? "border-[var(--app-line-strong)] bg-[var(--app-hover)] ring-1 ring-[var(--app-contrast)]/20"
                            : isToday
                              ? "border-[var(--app-line-strong)] bg-[var(--app-bg)]"
                              : "border-[var(--app-line)] bg-[var(--app-bg)]/40"
                        }`}
                      >
                        <span className="text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--app-muted)]">
                          {new Intl.DateTimeFormat(locale, {
                            weekday: "short",
                          }).format(date)}
                        </span>
                        <span
                          className={`mt-1.5 grid size-7 place-items-center rounded-lg text-[12px] ${
                            isToday
                              ? "bg-[var(--app-contrast)] font-semibold text-[var(--app-contrast-text)]"
                              : isSelected
                                ? "bg-[var(--app-active)] font-semibold text-[var(--app-text)]"
                                : "text-[var(--app-text)]"
                          }`}
                        >
                          {date.getDate()}
                        </span>
                        <span className="mt-2 flex w-full min-w-0 flex-col gap-1">
                          {dayEvents.slice(0, 2).map((item) => (
                            <span
                              key={item.id}
                              className="flex w-full items-center gap-1.5 truncate rounded-md border border-[var(--app-line)] bg-[var(--app-surface)] px-1.5 py-1 text-[9.5px] leading-tight text-[var(--app-text-soft)]"
                            >
                              <span
                                className={`size-1.5 shrink-0 rounded-full ${eventTone(item).dot}`}
                              />
                              <span className="truncate">{item.title}</span>
                            </span>
                          ))}
                          {dayEvents.length > 2 ? (
                            <span className="pl-0.5 text-[9.5px] text-[var(--app-muted)]">
                              +{dayEvents.length - 2} {t("agenda")}
                            </span>
                          ) : dayEvents.length === 0 ? (
                            <span className="mt-auto pt-1 text-[10px] text-[var(--app-muted)]">
                              {t("Tidak ada agenda")}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : selectedDayEvents.length === 0 ? (
              <div className="grid min-h-[300px] place-items-center p-5 sm:min-h-[380px]">
                <div className="max-w-[340px] text-center">
                  <span className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl border border-[var(--app-line)] bg-[var(--app-hover)] text-[var(--app-text-soft)]">
                    <Clock3 size={20} aria-hidden="true" />
                  </span>
                  <h3 className="m-0 text-[15px] font-semibold text-[var(--app-text)]">
                    {selectedDate
                      ? formatLongDate(selectedDate, locale)
                      : t("Pilih tanggal")}
                  </h3>
                  <p className="mb-0 mt-2 text-[12.5px] leading-relaxed text-[var(--app-muted)]">
                    {t("Belum ada jadwal untuk ditampilkan pada tanggal ini.")}
                  </p>
                  <p className="mb-0 mt-1 text-[11.5px] leading-relaxed text-[var(--app-muted)]">
                    {user
                      ? t("Tambahkan agenda untuk tanggal ini di panel Agenda.")
                      : t("Masuk terlebih dahulu untuk menyimpan agenda.")}
                  </p>
                </div>
              </div>
            ) : (
              <ol
                className="m-0 list-none p-4 sm:p-5"
                aria-label={t("Garis waktu agenda")}
              >
                {selectedDayEvents
                  .slice()
                  .sort((left, right) =>
                    left.starts_at.localeCompare(right.starts_at),
                  )
                  .map((item) => {
                    const starts = new Date(item.starts_at);
                    const ends = new Date(item.ends_at);
                    const timeFormat = new Intl.DateTimeFormat(locale, {
                      hour: "2-digit",
                      minute: "2-digit",
                    });
                    const hasEnd =
                      !Number.isNaN(ends.getTime()) &&
                      item.ends_at !== item.starts_at;
                    const tone = eventTone(item);
                    return (
                      <li
                        key={item.id}
                        className="group relative flex gap-3 pb-4 last:pb-0 sm:gap-4"
                      >
                        <div className="flex w-12 shrink-0 flex-col items-end pt-0.5 sm:w-14">
                          <span className="text-[11.5px] font-semibold tabular-nums text-[var(--app-text)]">
                            {timeFormat.format(starts)}
                          </span>
                          {hasEnd ? (
                            <span className="text-[9.5px] tabular-nums text-[var(--app-muted)]">
                              {timeFormat.format(ends)}
                            </span>
                          ) : null}
                        </div>
                        <div className="relative flex flex-col items-center">
                          <span
                            className={`mt-1 size-2.5 shrink-0 rounded-full ring-4 ring-[var(--app-surface)] ${tone.dot}`}
                          />
                          <span className="w-px flex-1 bg-[var(--app-line)] group-last:hidden" />
                        </div>
                        <div
                          className={`min-w-0 flex-1 rounded-xl border border-l-2 border-[var(--app-line)] bg-[var(--app-bg)] px-3.5 py-3 transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-[var(--app-line-strong)] group-hover:bg-[var(--app-hover)] ${tone.border}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="m-0 text-[13.5px] font-medium text-[var(--app-text)]">
                                {item.title}
                              </p>
                              <p className="mb-0 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--app-muted)]">
                                <span className="inline-flex items-center gap-1">
                                  <Clock3 size={11} aria-hidden="true" />
                                  {timeFormat.format(starts)}
                                  {hasEnd
                                    ? ` – ${timeFormat.format(ends)}`
                                    : ""}
                                </span>
                                {item.location?.trim() ? (
                                  <span>{item.location}</span>
                                ) : null}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleDeleteEvent(item.id)}
                              aria-label={`${t("Hapus")} ${item.title}`}
                              className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-[var(--app-muted)] transition-colors hover:bg-[var(--app-hover)] hover:text-red-400 disabled:opacity-50"
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
              </ol>
            )}
          </section>

          <aside className="app-rise min-w-0 overflow-hidden rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] min-[1080px]:sticky min-[1080px]:top-4">
            <div className="border-b border-[var(--app-line)] p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="mb-1 text-[10px] font-medium tracking-[0.08em] text-[var(--app-muted)] uppercase">
                    {t("Agenda")}
                  </p>
                  <h2 className="m-0 text-[14px] font-semibold text-[var(--app-text)]">
                    {t("Jadwal terpilih")}
                  </h2>
                </div>
                {selectedDate ? (
                  <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border border-[var(--app-line-strong)] bg-[var(--app-bg)]">
                    <span className="text-[17px] font-semibold leading-none text-[var(--app-text-strong)]">
                      {selectedDate.getDate()}
                    </span>
                    <span className="mt-1 text-[8px] font-medium uppercase tracking-[0.08em] text-[var(--app-muted)]">
                      {new Intl.DateTimeFormat(locale, {
                        weekday: "short",
                      }).format(selectedDate)}
                    </span>
                  </div>
                ) : (
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-[var(--app-line)] bg-[var(--app-bg)] text-[var(--app-muted)]">
                    <CalendarDays size={17} aria-hidden="true" />
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--app-line)] bg-[var(--app-bg)] p-1">
                {AGENDA_VIEWS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={view === value}
                    onClick={() => setView(value)}
                    className={`min-h-8 cursor-pointer rounded-lg px-1 text-[10.5px] transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--app-ring)] ${
                      view === value
                        ? "bg-[var(--app-contrast)] font-medium text-[var(--app-contrast-text)]"
                        : "text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]"
                    }`}
                  >
                    {t(label)}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4">
              <p className="mb-1 text-[10px] font-medium tracking-[0.07em] text-[var(--app-muted)] uppercase">
                {selectedDate
                  ? formatLongDate(selectedDate, locale)
                  : t("Pilih tanggal")}
              </p>
              {selectedDate ? (
                <p className="mb-0 text-[11px] text-[var(--app-muted)]">
                  {selectedDayEvents.length > 0
                    ? `${selectedDayEvents.length} ${t("agenda")}`
                    : t("Tidak ada agenda")}
                </p>
              ) : null}

              {loading ? (
                <p className="mt-3 text-[11.5px] text-[var(--app-muted)]">
                  {t("Memuat agenda...")}
                </p>
              ) : selectedDayEvents.length === 0 ? (
                <div className="mt-3 rounded-xl border border-dashed border-[var(--app-line-strong)] px-3 py-5 text-center">
                  <span className="mx-auto mb-2 grid size-8 place-items-center rounded-lg bg-[var(--app-hover)] text-[var(--app-muted)]">
                    <ListChecks size={15} aria-hidden="true" />
                  </span>
                  <p className="m-0 text-[12px] font-medium text-[var(--app-text-soft)]">
                    {t("Belum ada agenda")}
                  </p>
                  <p className="mb-0 mt-1 text-[11px] leading-relaxed text-[var(--app-muted)]">
                    {user
                      ? t("Tambahkan agenda untuk tanggal ini di bawah.")
                      : t("Masuk terlebih dahulu untuk menyimpan agenda.")}
                  </p>
                </div>
              ) : (
                <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
                  {selectedDayEvents.map((item) => {
                    const itemTone = eventTone(item);
                    return (
                    <li
                      key={item.id}
                      className={`rounded-xl border border-l-2 border-[var(--app-line)] bg-[var(--app-bg)] px-3 py-2.5 transition-colors hover:border-[var(--app-line-strong)] ${itemTone.border}`}
                    >
                      {editingEventId === item.id ? (
                        <form
                          onSubmit={(event) => void handleUpdateEvent(event, item)}
                          className="grid gap-2"
                        >
                          <input
                            type="text"
                            required
                            value={editingTitle}
                            onChange={(event) =>
                              setEditingTitle(event.currentTarget.value)
                            }
                            maxLength={200}
                            aria-label={t("Judul agenda")}
                            className="h-8 rounded-md border border-[var(--app-line-strong)] bg-[var(--app-bg)] px-2 text-[11.5px] text-[var(--app-text)]"
                          />
                          <div className="flex gap-2">
                            <input
                              type="time"
                              required
                              value={editingTime}
                              onChange={(event) =>
                                setEditingTime(event.currentTarget.value)
                              }
                              aria-label={t("Waktu mulai")}
                              className="h-8 rounded-md border border-[var(--app-line-strong)] bg-[var(--app-bg)] px-2 text-[11.5px] text-[var(--app-text)]"
                            />
                            <button
                              type="submit"
                              disabled={saving}
                              className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-md bg-[var(--app-contrast)] px-2 text-[10.5px] text-[var(--app-contrast-text)] disabled:opacity-60"
                            >
                              <Save size={12} aria-hidden="true" />
                              {t("Simpan")}
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => setEditingEventId(null)}
                              className="h-8 cursor-pointer rounded-md border border-[var(--app-line-strong)] px-2 text-[10.5px] text-[var(--app-text-soft)]"
                            >
                              {t("Batal")}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`grid size-8 shrink-0 place-items-center rounded-lg border border-[var(--app-line)] bg-[var(--app-surface)] text-[10px] font-semibold tabular-nums text-[var(--app-text-soft)]`}
                            >
                              {new Intl.DateTimeFormat(locale, {
                                hour: "2-digit",
                                minute: "2-digit",
                              }).format(new Date(item.starts_at))}
                            </span>
                            <div className="min-w-0">
                              <p className="m-0 truncate text-[12px] font-medium text-[var(--app-text)]">
                                {item.title}
                              </p>
                              <p className="m-0 flex items-center gap-1 text-[10px] text-[var(--app-muted)]">
                                <span
                                  className={`size-1.5 rounded-full ${itemTone.dot}`}
                                />
                                {formatLongDate(new Date(item.starts_at), locale)}
                              </p>
                            </div>
                          </div>
                          {user ? (
                            <div className="flex shrink-0 items-center">
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => startEditingEvent(item)}
                                aria-label={`${t("Edit")} ${item.title}`}
                                className="grid size-7 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]"
                              >
                                <Pencil size={13} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void handleDeleteEvent(item.id)}
                                aria-label={`${t("Hapus")} ${item.title}`}
                                className="grid size-7 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-red-400"
                              >
                                <Trash2 size={13} aria-hidden="true" />
                              </button>
                            </div>
                          ) : null}
                        </div>
                      )}
                    </li>
                    );
                  })}
                </ul>
              )}

              {user && selectedDate ? (
                <form
                  onSubmit={handleAddEvent}
                  className="mt-4 grid gap-2 border-t border-[var(--app-line)] pt-3"
                >
                  <p className="m-0 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.07em] text-[var(--app-muted)]">
                    <Plus size={12} aria-hidden="true" />
                    {t("Tambah agenda")}
                  </p>
                  <input
                    id="calendar-event-title"
                    name="title"
                    type="text"
                    required
                    maxLength={200}
                    value={newTitle}
                    onChange={(event) => setNewTitle(event.target.value)}
                    placeholder={t("Judul agenda baru")}
                    aria-label={t("Judul agenda baru")}
                    className="h-9 rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-bg)] px-2.5 text-[12px] text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)] focus:border-[var(--app-ring)]"
                  />
                  <div className="flex gap-2">
                    <input
                      id="calendar-event-time"
                      name="time"
                      type="time"
                      value={newTime}
                      onChange={(event) => setNewTime(event.target.value)}
                      aria-label={t("Waktu mulai")}
                      className="h-9 w-28 rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-bg)] px-2 text-[12px] text-[var(--app-text)] outline-none focus:border-[var(--app-ring)]"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--app-contrast)] px-3 text-[11.5px] font-medium text-[var(--app-contrast-text)] transition-opacity hover:opacity-90 disabled:opacity-60"
                    >
                      <Plus size={14} aria-hidden="true" />
                      {saving ? t("Menyimpan...") : t("Tambah")}
                    </button>
                  </div>
                </form>
              ) : null}

              {upcomingList.length > 0 ? (
                <div className="mt-4 border-t border-[var(--app-line)] pt-3">
                  <p className="m-0 text-[10px] font-semibold uppercase tracking-[0.07em] text-[var(--app-muted)]">
                    {t("Agenda berikutnya")}
                  </p>
                  <ul className="m-0 mt-2 flex list-none flex-col gap-1 p-0">
                    {upcomingList.slice(0, 3).map((item) => {
                      const starts = new Date(item.starts_at);
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => selectDate(starts)}
                            aria-label={`${t("Lompat ke agenda")} ${item.title}`}
                            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--app-ring)]"
                          >
                            <span
                              className={`size-1.5 shrink-0 rounded-full ${eventTone(item).dot}`}
                            />
                            <span className="min-w-0 flex-1 truncate text-[11.5px] text-[var(--app-text-soft)]">
                              {item.title}
                            </span>
                            <span className="shrink-0 text-[10px] tabular-nums text-[var(--app-muted)]">
                              {new Intl.DateTimeFormat(locale, {
                                day: "numeric",
                                month: "short",
                              }).format(starts)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}

              <div className="mt-4 grid gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate("tasks")}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--app-line-strong)] px-3 text-[12px] font-medium text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
                >
                  <ListChecks size={14} aria-hidden="true" />
                  {t("Buka tugas")}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("integrations")}
                  title={t("Buka halaman Integrasi untuk menghubungkan Google Calendar.")}
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--app-line)] px-3 text-[12px] font-medium text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
                >
                  {t("Hubungkan Google Calendar")}
                  <Plug size={14} aria-hidden="true" />
                </button>
              </div>
              <p className="mb-0 mt-3 text-center text-[10.5px] leading-relaxed text-[var(--app-muted)]">
                {t("Agenda disimpan di Supabase; sinkronisasi Google Calendar otomatis belum aktif.")}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
