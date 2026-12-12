"use client";

import Image from "next/image";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CircleHelp,
  FileText,
  ListChecks,
  MessageSquare,
  Plug,
  type LucideIcon,
} from "lucide-react";
import { INTEGRATIONS } from "../../lib/integrations";

type DashboardProps = {
  onNavigate: (id: string) => void;
};

const SUMMARY: {
  label: string;
  status: string;
  description: string;
  icon: LucideIcon;
  destination: string;
}[] = [
  {
    label: "Tugas",
    status: "Belum ada data",
    description: "Daftar tugas belum tersimpan",
    icon: ListChecks,
    destination: "tasks",
  },
  {
    label: "Jadwal",
    status: "Belum ada agenda",
    description: "Kalender belum tersambung",
    icon: CalendarDays,
    destination: "calendar",
  },
  {
    label: "Dokumen",
    status: "Belum tersedia",
    description: "Pemrosesan belum aktif",
    icon: FileText,
    destination: "chat",
  },
  {
    label: "Integrasi",
    status: "Belum tersambung",
    description: "Layanan eksternal belum aktif",
    icon: Plug,
    destination: "integrations",
  },
];

function RadarPlaceholder() {
  return (
    <svg
      viewBox="0 0 360 260"
      className="h-full w-full"
      role="img"
      aria-label="Grafik cakupan belajar menunggu data"
    >
      <g fill="none" stroke="var(--app-line-strong)" strokeWidth="1">
        <path d="m180 43 90 52v70l-90 52-90-52V95z" />
        <path d="m180 69 67 39v52l-67 39-67-39v-52z" />
        <path d="m180 95 45 26v26l-45 26-45-26v-26z" />
        <path d="M180 43v174M90 95l180 105M270 95 90 200" />
      </g>
      <g
        fill="var(--app-muted)"
        fontFamily="sans-serif"
        fontSize="10"
        textAnchor="middle"
      >
        <text x="180" y="27">Tugas</text>
        <text x="285" y="91">Jadwal</text>
        <text x="285" y="178">Catatan</text>
        <text x="180" y="235">Fokus</text>
        <text x="74" y="178">Dokumen</text>
        <text x="74" y="91">Chat</text>
      </g>
    </svg>
  );
}

function TrendPlaceholder() {
  return (
    <svg
      viewBox="0 0 520 230"
      className="h-full w-full"
      role="img"
      aria-label="Grafik aktivitas belajar menunggu data"
    >
      <g fill="none" stroke="var(--app-line)" strokeWidth="1">
        <path d="M38 25h458M38 70h458M38 115h458M38 160h458M38 205h458" />
        <path d="M38 25v180M152 25v180M267 25v180M381 25v180M496 25v180" />
      </g>
      <path d="M38 205h458" fill="none" stroke="var(--app-line-strong)" />
      <path d="M38 25v180" fill="none" stroke="var(--app-line-strong)" />
    </svg>
  );
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1480px] px-3 py-4 sm:px-5 sm:py-6">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1.5 text-[10.5px] font-medium tracking-[0.09em] text-[var(--app-muted)] uppercase">
              BrekVerse AI · ruang kerja akademik
            </p>
            <h1 className="m-0 text-[24px] font-semibold tracking-[-0.025em] text-[var(--app-text-strong)] sm:text-[28px]">
              Ringkasan akademik
            </h1>
            <p className="mb-0 mt-1.5 text-[12px] text-[var(--app-muted)]">
              Pantau tugas, jadwal, dan aktivitas belajar dari satu tempat.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[var(--app-line)] px-2.5 text-[10.5px] text-[var(--app-muted)]">
              <CircleHelp size={13} aria-hidden="true" />
              Pratinjau
            </span>
            <button
              type="button"
              onClick={() => onNavigate("chat")}
              className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-[var(--app-contrast)] px-3 text-[11px] font-medium text-[var(--app-contrast-text)] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
            >
              <MessageSquare size={14} aria-hidden="true" />
              Buka chat
            </button>
          </div>
        </header>

        <div className="grid items-start gap-3 lg:grid-cols-[190px_minmax(0,1fr)]">
          <aside
            aria-label="Navigasi dashboard"
            className="rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-3 lg:sticky lg:top-4"
          >
            <p className="mb-2 px-2 text-[9px] font-semibold tracking-[0.08em] text-[var(--app-muted)] uppercase">
              Menu dashboard
            </p>
            <nav className="grid grid-cols-2 gap-1 lg:grid-cols-1">
              {[
                { label: "Ringkasan", destination: "dashboard", icon: CircleHelp },
                { label: "Tugas", destination: "tasks", icon: ListChecks },
                { label: "Kalender", destination: "calendar", icon: CalendarDays },
                { label: "Integrasi", destination: "integrations", icon: Plug },
                { label: "Buka chat", destination: "chat", icon: MessageSquare },
              ].map((item) => {
                const Icon = item.icon;
                const active = item.destination === "dashboard";

                return (
                  <button
                    key={item.destination}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => onNavigate(item.destination)}
                    className={`flex min-h-9 items-center gap-2 rounded-lg px-2.5 text-left text-[10.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] ${
                      active
                        ? "bg-[var(--app-hover)] text-[var(--app-text-strong)]"
                        : "text-[var(--app-text-soft)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)]"
                    }`}
                  >
                    <Icon size={14} aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          <main className="min-w-0">
        <section
          aria-label="Status fitur"
          className="mb-3 grid gap-2 sm:grid-cols-2 min-[1100px]:grid-cols-4"
        >
          {SUMMARY.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.destination)}
                className="group flex min-h-[78px] min-w-0 items-center gap-3 rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] px-3 py-3 text-left transition-colors hover:border-[var(--app-line-strong)] hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--app-line)] bg-[var(--app-hover)] text-[#78b9bd]">
                  <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] text-[var(--app-muted)]">
                    {item.label}
                  </span>
                  <span className="mt-1 block truncate text-[11.5px] font-medium text-[var(--app-text)]">
                    {item.status}
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] text-[var(--app-muted)]">
                    {item.description}
                  </span>
                </span>
                <ArrowRight
                  size={13}
                  className="shrink-0 text-[var(--app-muted)] opacity-0 transition-opacity group-hover:opacity-100"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </section>

        <div className="grid items-start gap-3 min-[1120px]:grid-cols-[minmax(0,1fr)_276px]">
          <div className="grid min-w-0 gap-3 min-[760px]:grid-cols-2">
            <section className="min-w-0 rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-3.5 sm:p-4">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <h2 className="m-0 text-[12px] font-semibold text-[var(--app-text)]">
                    Cakupan belajar
                  </h2>
                  <p className="mb-0 mt-1 text-[10px] text-[var(--app-muted)]">
                    Gambaran aktivitas akademik
                  </p>
                </div>
                <span className="rounded-full border border-[var(--app-line)] px-2 py-1 text-[9px] text-[var(--app-muted)]">
                  Menunggu data
                </span>
              </div>
              <div className="relative mx-auto h-[220px] max-w-[360px]">
                <RadarPlaceholder />
                <span className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--app-line-strong)] bg-[var(--app-surface)] px-2.5 py-1 text-[9px] text-[var(--app-muted)]">
                  Belum ada data
                </span>
              </div>
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 border-t border-[var(--app-line)] pt-2 text-[9.5px] text-[var(--app-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-[#78b9bd]" />
                  Tugas
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-[var(--app-line-strong)]" />
                  Jadwal
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-[var(--app-muted)]" />
                  Catatan
                </span>
              </div>
            </section>

            <section className="min-w-0 rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-3.5 sm:p-4">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <h2 className="m-0 text-[12px] font-semibold text-[var(--app-text)]">
                    Aktivitas dari waktu ke waktu
                  </h2>
                  <p className="mb-0 mt-1 text-[10px] text-[var(--app-muted)]">
                    Ringkasan aktivitas belajar
                  </p>
                </div>
                <span className="rounded-full border border-[var(--app-line)] px-2 py-1 text-[9px] text-[var(--app-muted)]">
                  Belum tersedia
                </span>
              </div>
              <div className="relative mt-3 h-[205px]">
                <TrendPlaceholder />
                <div className="absolute inset-0 grid place-items-center">
                  <p className="rounded-lg border border-[var(--app-line)] bg-[var(--app-surface)]/95 px-3 py-2 text-center text-[10px] text-[var(--app-muted)]">
                    Grafik akan terisi setelah aktivitas tersimpan
                  </p>
                </div>
              </div>
              <div className="flex justify-between border-t border-[var(--app-line)] pt-2 text-[9px] text-[var(--app-muted)]">
                <span>Aktivitas</span>
                <span>Waktu</span>
              </div>
            </section>

            <section className="min-w-0 rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-3.5 sm:p-4">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <h2 className="m-0 text-[12px] font-semibold text-[var(--app-text)]">
                    Aktivitas terbaru
                  </h2>
                  <p className="mb-0 mt-1 text-[10px] text-[var(--app-muted)]">
                    Perubahan dan pekerjaan terakhir
                  </p>
                </div>
                <Bell
                  size={14}
                  className="text-[var(--app-muted)]"
                  aria-hidden="true"
                />
              </div>
              <div className="grid min-h-[104px] place-items-center rounded-lg border border-dashed border-[var(--app-line)] px-3 py-4 text-center">
                <p className="m-0 text-[10.5px] leading-relaxed text-[var(--app-muted)]">
                  Belum ada aktivitas yang tersimpan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("chat")}
                className="mt-2 flex min-h-8 w-full items-center justify-between border-t border-[var(--app-line)] pt-2 text-left text-[10px] font-medium text-[var(--app-text-soft)] hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
              >
                Mulai dari chat
                <ArrowRight size={12} aria-hidden="true" />
              </button>
            </section>

            <section className="min-w-0 rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-3.5 sm:p-4">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <h2 className="m-0 text-[12px] font-semibold text-[var(--app-text)]">
                    Tugas perlu perhatian
                  </h2>
                  <p className="mb-0 mt-1 text-[10px] text-[var(--app-muted)]">
                    Daftar prioritas dan deadline
                  </p>
                </div>
                <ListChecks
                  size={15}
                  className="text-[var(--app-muted)]"
                  aria-hidden="true"
                />
              </div>
              <div className="grid min-h-[104px] place-items-center rounded-lg border border-dashed border-[var(--app-line)] px-3 py-4 text-center">
                <p className="m-0 text-[10.5px] leading-relaxed text-[var(--app-muted)]">
                  Tugas belum tersedia karena penyimpanan belum terhubung.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("tasks")}
                className="mt-2 flex min-h-8 w-full items-center justify-between border-t border-[var(--app-line)] pt-2 text-left text-[10px] font-medium text-[var(--app-text-soft)] hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
              >
                Lihat semua tugas
                <ArrowRight size={12} aria-hidden="true" />
              </button>
            </section>
          </div>

          <aside className="grid min-w-0 gap-3 min-[1120px]:sticky min-[1120px]:top-4">
            <section className="overflow-hidden rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)]">
              <div className="border-b border-[var(--app-line)] px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="m-0 text-[12px] font-semibold text-[var(--app-text)]">
                      Agenda
                    </h2>
                    <p className="mb-0 mt-1 text-[10px] text-[var(--app-muted)]">
                      Tugas dan jadwal berikutnya
                    </p>
                  </div>
                  <CalendarDays
                    size={15}
                    className="text-[#78b9bd]"
                    aria-hidden="true"
                  />
                </div>
              </div>
              <div className="p-3.5">
                <div className="grid min-h-[110px] place-items-center rounded-lg border border-dashed border-[var(--app-line)] px-3 py-4 text-center">
                  <div>
                    <p className="m-0 text-[10.5px] font-medium text-[var(--app-text-soft)]">
                      Belum ada agenda
                    </p>
                    <p className="mb-0 mt-1 text-[9.5px] leading-relaxed text-[var(--app-muted)]">
                      Kalender belum terhubung ke data tugas.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("calendar")}
                  className="mt-2 flex min-h-8 w-full items-center justify-between text-left text-[10px] font-medium text-[var(--app-text-soft)] hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
                >
                  Buka kalender
                  <ArrowRight size={12} aria-hidden="true" />
                </button>
              </div>
            </section>

            <section className="rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div>
                  <h2 className="m-0 text-[12px] font-semibold text-[var(--app-text)]">
                    Koneksi layanan
                  </h2>
                  <p className="mb-0 mt-1 text-[10px] text-[var(--app-muted)]">
                    Status integrasi eksternal
                  </p>
                </div>
                <Plug
                  size={14}
                  className="text-[var(--app-muted)]"
                  aria-hidden="true"
                />
              </div>
              <ul className="m-0 list-none p-0">
                {INTEGRATIONS.map((integration) => {
                  const Icon = integration.icon;
                  return (
                    <li
                      key={integration.name}
                      className="flex items-center gap-2 border-t border-[var(--app-line)] py-2 first:border-t-0"
                    >
                      <Icon
                        size={13}
                        className="shrink-0 text-[var(--app-muted)]"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate text-[10px] text-[var(--app-text-soft)]">
                        {integration.name}
                      </span>
                      <span className="size-1.5 shrink-0 rounded-full bg-[var(--app-line-strong)]" />
                    </li>
                  );
                })}
              </ul>
              <button
                type="button"
                onClick={() => onNavigate("integrations")}
                className="mt-1 flex min-h-8 w-full items-center justify-between border-t border-[var(--app-line)] pt-2 text-left text-[10px] font-medium text-[var(--app-text-soft)] hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
              >
                Lihat integrasi
                <ArrowRight size={12} aria-hidden="true" />
              </button>
            </section>

            <section className="overflow-hidden rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)]">
              <div className="relative aspect-[16/8]">
                <Image
                  src="/dashboard-study.svg"
                  alt=""
                  fill
                  sizes="(max-width: 1120px) 100vw, 276px"
                  className="object-cover"
                />
              </div>
              <div className="border-t border-[var(--app-line)] px-3.5 py-3">
                <h2 className="m-0 text-[11.5px] font-medium text-[var(--app-text-soft)]">
                  Ruang belajar BrekVerse
                </h2>
                <p className="mb-0 mt-1 text-[9.5px] leading-relaxed text-[var(--app-muted)]">
                  Ilustrasi dekoratif; belum menampilkan data akun.
                </p>
              </div>
            </section>
          </aside>
        </div>
          </main>
        </div>
      </div>
    </div>
  );
}
