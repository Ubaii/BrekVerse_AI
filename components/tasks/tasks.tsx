"use client";

import { CalendarDays, CircleHelp, ListChecks } from "lucide-react";

type TasksProps = {
  onNavigate: (id: string) => void;
};

export default function Tasks({ onNavigate }: TasksProps) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[960px] px-4 py-6 sm:px-6 sm:py-9">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[11px] font-medium tracking-[0.09em] text-[var(--app-muted)] uppercase">
              Ruang kerja akademik
            </p>
            <h1 className="m-0 text-[26px] font-semibold tracking-[-0.025em] text-[var(--app-text-strong)] sm:text-[30px]">
              Tugas
            </h1>
            <p className="mb-0 mt-2 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
              Daftar tugas dan deadline akan ditampilkan di sini.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--app-line)] bg-[var(--app-hover)] px-3 py-1.5 text-[11.5px] text-[var(--app-muted)]">
            <CircleHelp size={13} aria-hidden="true" />
            Belum terhubung
          </span>
        </header>

        <section className="overflow-hidden rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--app-line)] px-4 py-4 sm:px-5">
            <div>
              <h2 className="m-0 text-[14px] font-semibold text-[var(--app-text)]">
                Semua tugas
              </h2>
              <p className="mb-0 mt-1 text-[12px] text-[var(--app-muted)]">
                Tugas belum tersimpan di aplikasi.
              </p>
            </div>
            <button
              type="button"
              disabled
              title="Pembuatan tugas tersedia setelah backend tersambung."
              className="inline-flex h-9 cursor-not-allowed items-center gap-2 rounded-lg border border-[var(--app-line)] px-3 text-[12px] text-[var(--app-muted)] opacity-70"
            >
              <ListChecks size={15} aria-hidden="true" />
              Tambah tugas
            </button>
          </div>

          <div className="grid min-h-[300px] place-items-center px-5 py-12 text-center sm:min-h-[360px]">
            <div className="max-w-[390px]">
              <span className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl border border-[var(--app-line)] bg-[var(--app-hover)] text-[var(--app-text-soft)]">
                <ListChecks size={21} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <h3 className="m-0 text-[17px] font-semibold text-[var(--app-text)]">
                Belum ada daftar tugas
              </h3>
              <p className="mb-0 mt-2 text-[13px] leading-relaxed text-[var(--app-muted)]">
                Backend tugas belum tersedia, jadi belum ada tugas yang bisa
                ditampilkan atau ditambahkan.
              </p>
              <button
                type="button"
                onClick={() => onNavigate("calendar")}
                className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--app-line-strong)] px-3.5 text-[12.5px] font-medium text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
              >
                <CalendarDays size={15} aria-hidden="true" />
                Lihat kalender
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
