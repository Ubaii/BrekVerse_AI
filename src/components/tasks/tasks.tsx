"use client";

import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  Clock3,
  ListChecks,
  Plus,
} from "lucide-react";
import { useTranslate } from "../../lib/i18n";

type TasksProps = {
  onNavigate: (id: string) => void;
};

const metrics = [
  { label: "Total tugas", icon: ListChecks },
  { label: "Belum selesai", icon: Clock3 },
  { label: "Selesai", icon: CheckCircle2 },
  { label: "Deadline terdekat", icon: CalendarDays },
];

export default function Tasks({ onNavigate }: TasksProps) {
  const t = useTranslate();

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
            {t("Penyimpanan belum terhubung")}
          </span>
        </header>

        <section
          aria-label={t("Ringkasan tugas")}
          className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          {metrics.map(({ label, icon: Icon }) => (
            <article
              key={label}
              className="rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="m-0 text-[12px] text-[var(--app-muted)]">
                  {t(label)}
                </p>
                <Icon
                  size={16}
                  strokeWidth={1.8}
                  className="text-[var(--app-text-soft)]"
                  aria-hidden="true"
                />
              </div>
              <p className="mb-0 mt-3 text-[27px] font-semibold leading-none text-[var(--app-text-strong)]">
                —
              </p>
              <p className="mb-0 mt-2 text-[10.5px] text-[var(--app-muted)]">
                {t("Menunggu data tugas")}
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
                  {t("Tugas belum tersimpan di aplikasi.")}
                </p>
              </div>
              <button
                type="button"
                disabled
                title={t("Pembuatan tugas tersedia setelah backend tersambung.")}
                className="inline-flex h-9 cursor-not-allowed items-center gap-2 rounded-lg border border-[var(--app-line)] px-3 text-[12px] font-medium text-[var(--app-muted)] opacity-70"
              >
                <Plus size={15} aria-hidden="true" />
                {t("Tambah tugas")}
              </button>
            </header>

            <div className="hidden grid-cols-[minmax(220px,1.5fr)_minmax(120px,1fr)_minmax(120px,1fr)_100px_110px] gap-3 border-b border-[var(--app-line)] px-5 py-2.5 text-[10.5px] font-medium text-[var(--app-muted)] sm:grid">
              <span>{t("Nama tugas")}</span>
              <span>{t("Mata kuliah")}</span>
              <span>{t("Deadline")}</span>
              <span>{t("Prioritas")}</span>
              <span>{t("Status")}</span>
            </div>

            <div className="grid min-h-[300px] place-items-center px-5 py-10 text-center sm:min-h-[340px]">
              <div className="max-w-[420px]">
                <span className="mx-auto mb-4 grid size-12 place-items-center rounded-xl border border-[var(--app-line)] bg-[var(--app-hover)] text-[var(--app-text-soft)]">
                  <ListChecks size={21} strokeWidth={1.7} aria-hidden="true" />
                </span>
                <h3 className="m-0 text-[16px] font-semibold text-[var(--app-text)]">
                  {t("Belum ada daftar tugas")}
                </h3>
                <p className="mb-0 mt-2 text-[12px] leading-relaxed text-[var(--app-muted)]">
                  {t(
                    "Backend tugas belum tersedia, jadi belum ada tugas yang bisa ditampilkan atau ditambahkan.",
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("calendar")}
                  className="mt-5 inline-flex min-h-9 items-center gap-2 rounded-lg border border-[var(--app-line-strong)] px-3 text-[11.5px] font-medium text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
                >
                  <CalendarDays size={14} aria-hidden="true" />
                  {t("Lihat kalender")}
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          <aside className="grid gap-4">
            <section className="rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4">
              <div className="flex items-center gap-2">
                <CircleHelp
                  size={15}
                  className="text-[var(--app-text-soft)]"
                  aria-hidden="true"
                />
                <h2 className="m-0 text-[12.5px] font-semibold text-[var(--app-text)]">
                  {t("Ketersediaan fitur")}
                </h2>
              </div>
              <p className="mb-0 mt-2 text-[11.5px] leading-relaxed text-[var(--app-muted)]">
                {t(
                  "Daftar tugas belum dapat dimuat atau disimpan karena backend tugas belum terhubung.",
                )}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--app-line)] pt-3">
                <span className="text-[11px] text-[var(--app-muted)]">
                  {t("Status penyimpanan")}
                </span>
                <span className="rounded-full border border-[var(--app-line)] px-2 py-1 text-[10px] text-[var(--app-muted)]">
                  {t("Belum terhubung")}
                </span>
              </div>
            </section>

            <section className="rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4">
              <h2 className="m-0 text-[12.5px] font-semibold text-[var(--app-text)]">
                {t("Pengingat")}
              </h2>
              <p className="mb-0 mt-2 text-[11.5px] leading-relaxed text-[var(--app-muted)]">
                {t(
                  "Pengingat deadline akan muncul setelah tugas tersimpan dan notifikasi tersedia.",
                )}
              </p>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
