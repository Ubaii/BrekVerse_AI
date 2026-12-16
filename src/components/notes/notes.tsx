"use client";

import {
  CircleHelp,
  FileText,
  NotebookPen,
  Plus,
  Save,
  Search,
} from "lucide-react";
import { useTranslate } from "../../lib/i18n";

const fieldClass =
  "h-10 w-full rounded-lg border border-[var(--app-line)] bg-[var(--app-hover)] px-3 text-[12px] text-[var(--app-muted)] outline-none placeholder:text-[var(--app-muted)] disabled:cursor-not-allowed";

export default function Notes() {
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
              {t("Catatan")}
            </h1>
            <p className="mb-0 mt-1.5 max-w-[620px] text-[13px] leading-relaxed text-[var(--app-muted)]">
              {t("Ruang untuk menyimpan catatan kuliah dan ide belajar.")}
            </p>
          </div>
          <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[var(--app-line)] px-3 text-[11px] text-[var(--app-muted)]">
            <CircleHelp size={13} aria-hidden="true" />
            {t("Penyimpanan belum terhubung")}
          </span>
        </header>

        <div className="grid min-h-[520px] gap-4 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.7fr)]">
          <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)]">
            <header className="flex items-center justify-between gap-3 border-b border-[var(--app-line)] px-4 py-4">
              <div>
                <h2 className="m-0 text-[13px] font-semibold text-[var(--app-text)]">
                  {t("Daftar catatan")}
                </h2>
                <p className="mb-0 mt-1 text-[11px] text-[var(--app-muted)]">
                  {t("Catatan belum dimuat")}
                </p>
              </div>
              <button
                type="button"
                disabled
                title={t("Pembuatan catatan tersedia setelah backend tersambung.")}
                aria-label={t("Buat catatan")}
                className="grid size-9 cursor-not-allowed place-items-center rounded-lg border border-[var(--app-line)] text-[var(--app-muted)] opacity-60"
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
                  type="search"
                  disabled
                  placeholder={t("Cari judul atau isi catatan")}
                  title={t("Pencarian tersedia setelah penyimpanan terhubung.")}
                  className={`${fieldClass} pl-9`}
                />
              </div>
            </div>

            <div className="grid flex-1 place-items-center px-5 py-10 text-center">
              <div className="max-w-[300px]">
                <span className="mx-auto mb-3 grid size-11 place-items-center rounded-xl border border-[var(--app-line)] bg-[var(--app-hover)] text-[var(--app-text-soft)]">
                  <NotebookPen size={19} strokeWidth={1.7} aria-hidden="true" />
                </span>
                <h3 className="m-0 text-[13px] font-semibold text-[var(--app-text)]">
                  {t("Belum ada catatan")}
                </h3>
                <p className="mb-0 mt-1.5 text-[11.5px] leading-relaxed text-[var(--app-muted)]">
                  {t(
                    "Backend catatan belum tersedia, jadi catatan belum dapat dimuat atau disimpan.",
                  )}
                </p>
              </div>
            </div>
          </section>

          <section className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)]">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--app-line)] px-4 py-4 sm:px-5">
              <div>
                <h2 className="m-0 text-[13px] font-semibold text-[var(--app-text)]">
                  {t("Editor catatan")}
                </h2>
                <p className="mb-0 mt-1 text-[11px] text-[var(--app-muted)]">
                  {t("Pilih catatan untuk melihat atau mengubah isinya.")}
                </p>
              </div>
              <button
                type="button"
                disabled
                title={t("Penyimpanan catatan belum tersedia.")}
                className="inline-flex h-9 cursor-not-allowed items-center gap-2 rounded-lg border border-[var(--app-line)] px-3 text-[11.5px] font-medium text-[var(--app-muted)] opacity-60"
              >
                <Save size={14} aria-hidden="true" />
                {t("Simpan")}
              </button>
            </header>

            <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
              <label className="grid gap-1.5 text-[11px] font-medium text-[var(--app-text-soft)]">
                {t("Judul catatan")}
                <input
                  type="text"
                  disabled
                  placeholder={t("Judul catatan")}
                  className={fieldClass}
                />
              </label>

              <label className="grid gap-1.5 text-[11px] font-medium text-[var(--app-text-soft)]">
                {t("Isi catatan")}
                <textarea
                  disabled
                  placeholder={t("Isi catatan")}
                  className="min-h-[230px] w-full resize-y rounded-lg border border-[var(--app-line)] bg-[var(--app-hover)] px-3 py-2.5 text-[12px] leading-relaxed text-[var(--app-muted)] outline-none placeholder:text-[var(--app-muted)] disabled:cursor-not-allowed"
                />
              </label>

              <div className="mt-auto flex items-start gap-2.5 rounded-lg border border-[var(--app-line)] px-3 py-3">
                <FileText
                  size={15}
                  className="mt-0.5 shrink-0 text-[var(--app-muted)]"
                  aria-hidden="true"
                />
                <p className="m-0 text-[11px] leading-relaxed text-[var(--app-muted)]">
                  {t(
                    "Catatan belum dikirim atau disimpan. Fitur akan aktif setelah backend tersedia.",
                  )}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
