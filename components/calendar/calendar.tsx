"use client";

import { useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CircleHelp,
  Clock3,
  ListChecks,
  Plug,
} from "lucide-react";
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

type CalendarProps = {
  onNavigate: (id: string) => void;
};

export default function Calendar({ onNavigate }: CalendarProps) {
  const preferences = useAppPreferences();
  const t = useTranslate();
  const locale = preferences.language === "en" ? "en-US" : "id-ID";
  const todaySnapshot = useSyncExternalStore(
    subscribeToToday,
    getTodaySnapshot,
    () => ""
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

  const visibleMonth = today
    ? new Date(today.year, today.month + monthOffset, 1)
    : null;
  const daysInMonth = visibleMonth
    ? new Date(
        visibleMonth.getFullYear(),
        visibleMonth.getMonth() + 1,
        0
      ).getDate()
    : 0;
  const selected = selectedDay ?? (monthOffset === 0 ? today?.day ?? null : null);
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
      new Date(2025, 0, index + 5)
    )
  );

  const selectDate = (date: Date) => {
    if (!today) return;
    setMonthOffset(
      (date.getFullYear() - today.year) * 12 + date.getMonth() - today.month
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

  const monthDays = visibleMonth
    ? (() => {
        const firstWeekday = visibleMonth.getDay();
        const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
        const gridStart = new Date(
          visibleMonth.getFullYear(),
          visibleMonth.getMonth(),
          1 - firstWeekday
        );
        return Array.from(
          { length: totalCells },
          (_, index) =>
            new Date(
              gridStart.getFullYear(),
              gridStart.getMonth(),
              gridStart.getDate() + index
            )
        );
      })()
    : [];

  const weekDays = selectedDate
    ? Array.from({ length: 7 }, (_, index) => {
        const sunday = new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth(),
          selectedDate.getDate() - selectedDate.getDay()
        );
        return new Date(
          sunday.getFullYear(),
          sunday.getMonth(),
          sunday.getDate() + index
        );
      })
    : [];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1480px] px-3 py-4 sm:px-5 sm:py-6">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1.5 text-[10.5px] font-medium tracking-[0.09em] text-[var(--app-muted)] uppercase">
              {t("Ruang kerja akademik")}
            </p>
            <h1 className="m-0 text-[24px] font-semibold tracking-[-0.025em] text-[var(--app-text-strong)] sm:text-[28px]">
              {t("Kalender")}
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--app-line)] bg-[var(--app-hover)] px-3 py-1.5 text-[11px] text-[var(--app-muted)]">
            <CircleHelp size={13} aria-hidden="true" />
            {t("Jadwal belum terhubung")}
          </span>
        </header>

        <div className="grid items-start gap-4 min-[1080px]:grid-cols-[minmax(0,1fr)_286px]">
          <section className="min-w-0 overflow-hidden rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)]">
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
                      className={`min-h-8 rounded-md px-2.5 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] ${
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
                  className="min-h-9 rounded-lg border border-[var(--app-line)] px-3 text-[11.5px] font-medium text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:opacity-50"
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
                              (view === "week" ? 7 : 1)
                          )
                        )
                      : undefined
                }
                disabled={!visibleMonth}
                className="grid size-8 place-items-center rounded-lg text-[var(--app-muted)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:opacity-50"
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
                              (view === "week" ? 7 : 1)
                          )
                        )
                      : undefined
                }
                disabled={!visibleMonth}
                className="grid size-8 place-items-center rounded-lg text-[var(--app-muted)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:opacity-50"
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
                <div className="mb-2 grid grid-cols-7">
                  {weekdays.map((day) => (
                    <span
                      key={day}
                      className="py-2 text-center text-[9.5px] font-medium text-[var(--app-muted)] sm:text-[11px]"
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
                    return (
                      <button
                        key={dateKey(date)}
                        type="button"
                        aria-label={`${t("Pilih")} ${formatLongDate(date, locale)}`}
                        aria-pressed={isSelected}
                        onClick={() => selectDate(date)}
                        className={`flex min-h-[48px] min-w-0 flex-col items-start rounded-lg border p-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--app-ring)] sm:min-h-[82px] sm:rounded-xl sm:p-2 ${
                          isSelected
                            ? "border-[var(--app-line-strong)] bg-[var(--app-hover)]"
                            : "border-[var(--app-line)] hover:bg-[var(--app-hover)]"
                        } ${!isCurrentMonth ? "opacity-45" : ""}`}
                      >
                        <span
                          className={`grid size-6 place-items-center rounded-md text-[10.5px] sm:size-7 sm:text-[12px] ${
                            isToday
                              ? "bg-[var(--app-contrast)] font-semibold text-[var(--app-contrast-text)]"
                              : "text-[var(--app-text-soft)]"
                          }`}
                        >
                          {date.getDate()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : view === "week" ? (
              <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4 sm:p-4 min-[1080px]:grid-cols-7">
                {weekDays.map((date) => {
                  const isSelected =
                    selectedDate !== null &&
                    dateKey(date) === dateKey(selectedDate);
                  const isToday =
                    today !== null &&
                    date.getFullYear() === today.year &&
                    date.getMonth() === today.month &&
                    date.getDate() === today.day;
                  return (
                    <button
                      key={dateKey(date)}
                      type="button"
                      aria-label={`${t("Pilih")} ${formatLongDate(date, locale)}`}
                      aria-pressed={isSelected}
                      onClick={() => selectDate(date)}
                      className={`flex min-h-[96px] flex-col items-start rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] ${
                        isSelected
                          ? "border-[var(--app-line-strong)] bg-[var(--app-hover)]"
                          : "border-[var(--app-line)] hover:bg-[var(--app-hover)]"
                      }`}
                    >
                      <span className="text-[10px] text-[var(--app-muted)]">
                        {new Intl.DateTimeFormat(locale, {
                          weekday: "short",
                        }).format(date)}
                      </span>
                      <span
                        className={`mt-2 grid size-7 place-items-center rounded-lg text-[12px] ${
                          isToday
                            ? "bg-[var(--app-contrast)] font-semibold text-[var(--app-contrast-text)]"
                            : "text-[var(--app-text)]"
                        }`}
                      >
                        {date.getDate()}
                      </span>
                      <span className="mt-auto pt-2 text-[10px] text-[var(--app-muted)]">
                        {t("Tidak ada agenda")}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid min-h-[300px] place-items-center p-5 sm:min-h-[380px]">
                <div className="max-w-[340px] text-center">
                  <span className="mx-auto mb-4 grid size-11 place-items-center rounded-2xl border border-[var(--app-line)] bg-[var(--app-hover)] text-[var(--app-text-soft)]">
                    <Clock3 size={19} aria-hidden="true" />
                  </span>
                  <h3 className="m-0 text-[15px] font-semibold text-[var(--app-text)]">
                    {selectedDate
                      ? formatLongDate(selectedDate, locale)
                      : t("Pilih tanggal")}
                  </h3>
                  <p className="mb-0 mt-2 text-[12.5px] leading-relaxed text-[var(--app-muted)]">
                    {t("Belum ada jadwal untuk ditampilkan pada tanggal ini.")}
                  </p>
                </div>
              </div>
            )}
          </section>

          <aside className="min-w-0 overflow-hidden rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] min-[1080px]:sticky min-[1080px]:top-4">
            <div className="border-b border-[var(--app-line)] p-4">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <h2 className="m-0 text-[14px] font-semibold text-[var(--app-text)]">
                    {t("Agenda")}
                  </h2>
                  <p className="mb-0 mt-1 text-[11px] text-[var(--app-muted)]">
                    {t("Jadwal terpilih")}
                  </p>
                </div>
                <CalendarDays
                  size={16}
                  className="mt-0.5 text-[var(--app-muted)]"
                  aria-hidden="true"
                />
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--app-hover)] p-1">
                {AGENDA_VIEWS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={view === value}
                    onClick={() => setView(value)}
                    className={`min-h-8 rounded-md px-1 text-[10.5px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--app-ring)] ${
                      view === value
                        ? "bg-[var(--app-active)] font-medium text-[var(--app-text)]"
                        : "text-[var(--app-muted)] hover:text-[var(--app-text)]"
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
              <div className="mt-3 rounded-xl border border-dashed border-[var(--app-line-strong)] px-3 py-5 text-center">
                <span className="mx-auto mb-2 grid size-8 place-items-center rounded-lg bg-[var(--app-hover)] text-[var(--app-muted)]">
                  <ListChecks size={15} aria-hidden="true" />
                </span>
                <p className="m-0 text-[12px] font-medium text-[var(--app-text-soft)]">
                  {t("Belum ada agenda")}
                </p>
                <p className="mb-0 mt-1 text-[11px] leading-relaxed text-[var(--app-muted)]">
                  {t("Data tugas dan jadwal belum tersambung.")}
                </p>
              </div>

              <div className="mt-4 grid gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate("tasks")}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[var(--app-line-strong)] px-3 text-[12px] font-medium text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
                >
                  <ListChecks size={14} aria-hidden="true" />
                  {t("Buka tugas")}
                </button>
                <button
                  type="button"
                  disabled
                  title={t("Integrasi kalender belum tersedia.")}
                  className="inline-flex min-h-10 cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-[var(--app-line)] px-3 text-[12px] text-[var(--app-muted)] opacity-70"
                >
                  {t("Hubungkan kalender")}
                  <Plug size={14} aria-hidden="true" />
                </button>
              </div>
              <p className="mb-0 mt-3 text-center text-[10.5px] leading-relaxed text-[var(--app-muted)]">
                {t("Kalender dapat dinavigasi, tetapi event belum disimpan.")}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
