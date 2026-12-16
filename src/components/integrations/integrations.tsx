"use client";

import { ArrowRight, Plug, ShieldCheck } from "lucide-react";
import { INTEGRATIONS, INTEGRATION_RULES } from "../../lib/integrations";
import { useTranslate } from "../../lib/i18n";

export default function Integrations() {
  const t = useTranslate();
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[1000px] px-4 py-6 sm:px-6 sm:py-9">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[11px] font-medium tracking-[0.09em] text-[var(--app-muted)] uppercase">
              {t("Ruang kerja akademik")}
            </p>
            <h1 className="m-0 text-[26px] font-semibold tracking-[-0.025em] text-[var(--app-text-strong)] sm:text-[30px]">
              {t("Integrasi")}
            </h1>
            <p className="mb-0 mt-2 max-w-[60ch] text-[13.5px] leading-relaxed text-[var(--app-muted)]">
              {t(
                "Layanan eksternal yang direncanakan untuk membantu mengelola aktivitas akademik."
              )}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--app-line)] bg-[var(--app-hover)] px-3 py-1.5 text-[11.5px] text-[var(--app-muted)]">
            <Plug size={13} aria-hidden="true" />
            {t("Belum ada yang terhubung")}
          </span>
        </header>

        <section className="grid gap-3 sm:grid-cols-2">
          {INTEGRATIONS.map((integration) => {
            const Icon = integration.icon;
            return (
              <article
                key={integration.name}
                className="flex min-h-[190px] flex-col rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4 sm:p-5"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <span className="grid size-10 place-items-center rounded-xl border border-[var(--app-line)] bg-[var(--app-hover)] text-[var(--app-text-soft)]">
                    <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span className="rounded-full border border-[var(--app-line)] px-2.5 py-1 text-[10.5px] text-[var(--app-muted)]">
                    {t("Belum tersedia")}
                  </span>
                </div>
                <h2 className="m-0 text-[14px] font-semibold text-[var(--app-text)]">
                  {t(integration.name)}
                </h2>
                <p className="mb-4 mt-1.5 flex-1 text-[12.5px] leading-relaxed text-[var(--app-muted)]">
                  {t(integration.description)}
                </p>
                <button
                  type="button"
                  disabled
                  title={t("Integrasi akan aktif setelah backend tersedia.")}
                  className="inline-flex min-h-9 w-fit cursor-not-allowed items-center gap-2 rounded-lg border border-[var(--app-line)] px-3 text-[12px] text-[var(--app-muted)] opacity-70"
                >
                  {t("Hubungkan")}
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </section>

        <section className="mt-4 rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2.5">
            <ShieldCheck
              size={17}
              strokeWidth={1.8}
              className="text-[var(--app-text-soft)]"
              aria-hidden="true"
            />
            <h2 className="m-0 text-[13.5px] font-semibold text-[var(--app-text)]">
              {t("Prinsip akses")}
            </h2>
          </div>
          <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
            {INTEGRATION_RULES.map((rule) => (
              <li
                key={rule}
                className="flex items-start gap-2 text-[12px] leading-relaxed text-[var(--app-muted)]"
              >
                <span
                  className="mt-2 size-1 shrink-0 rounded-full bg-[var(--app-muted)]"
                  aria-hidden="true"
                />
                {t(rule)}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
