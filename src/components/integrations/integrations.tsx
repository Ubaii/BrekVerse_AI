"use client";

import { ArrowRight, LogOut, Plug, ShieldCheck } from "lucide-react";
import { INTEGRATIONS, INTEGRATION_RULES } from "../../lib/integrations";
import { useTranslate } from "../../lib/i18n";
import type { IntegrationStatusItem } from "../../lib/api/backend";
import { useIntegrations } from "./use-integrations";

const actionButtonClass =
  "inline-flex min-h-9 w-fit cursor-pointer items-center gap-2 rounded-lg border border-[var(--app-line-strong)] px-3 text-[12px] text-[var(--app-text)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-60";
const dangerButtonClass =
  "inline-flex min-h-9 w-fit cursor-pointer items-center gap-2 rounded-lg border border-[var(--app-line-strong)] px-3 text-[12px] text-[var(--destructive)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-60";

function badgeLabel(
  status: IntegrationStatusItem | undefined,
  loading: boolean,
  loadFailed: boolean,
): string {
  if (loading && !loadFailed) return "Memeriksa...";
  if (!status) return loadFailed ? "Tidak diketahui" : "Belum tersedia";
  if (status.connected) return "Terhubung";
  if (status.available) return "Siap dihubungkan";
  return "Belum dikonfigurasi";
}

export default function Integrations() {
  const t = useTranslate();
  const {
    authReady,
    user,
    statuses,
    loadFailed,
    busyId,
    notice,
    noticeIsError,
    connect,
    disconnect,
    goToSignIn,
  } = useIntegrations();

  const connectedCount = statuses
    ? Object.values(statuses).filter((item) => item.connected).length
    : 0;
  const availableCount = statuses
    ? Object.values(statuses).filter((item) => item.available).length
    : 0;
  const loading = statuses === null;

  const headerBadge = loadFailed
    ? t("Backend belum terhubung")
    : statuses === null
      ? t("Memeriksa status...")
      : connectedCount > 0
        ? t("{count} terhubung").replace("{count}", String(connectedCount))
        : t("{count} siap dihubungkan").replace(
            "{count}",
            String(availableCount),
          );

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
            <p className="mb-0 mt-2 max-w-[62ch] text-[13.5px] leading-relaxed text-[var(--app-muted)]">
              {t(
                "Hubungkan Google Calendar, Gmail, dan Notion. Status di bawah dibaca langsung dari backend.",
              )}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--app-line)] bg-[var(--app-hover)] px-3 py-1.5 text-[11.5px] text-[var(--app-muted)]">
            <Plug size={13} aria-hidden="true" />
            {headerBadge}
          </span>
        </header>

        {loadFailed ? (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-[var(--app-line-strong)] bg-[var(--app-surface)] px-4 py-2.5 text-[12px] text-[var(--app-text-soft)]"
          >
            {t(
              "Status integrasi belum dapat dimuat dari backend. Pastikan server FastAPI berjalan.",
            )}
          </p>
        ) : null}

        {notice ? (
          <p
            role={noticeIsError ? "alert" : "status"}
            className="mb-4 rounded-xl border border-[var(--app-line-strong)] bg-[var(--app-surface)] px-4 py-2.5 text-[12px] text-[var(--app-text-soft)]"
          >
            {t(notice)}
          </p>
        ) : null}

        <section className="grid gap-3 sm:grid-cols-2">
          {INTEGRATIONS.map((integration) => {
            const Icon = integration.icon;
            const status = statuses?.[integration.id];
            const connected = Boolean(status?.connected);
            const available = Boolean(status?.available);
            const badge = badgeLabel(status, loading, loadFailed);
            return (
              <article
                key={integration.id}
                className="flex min-h-[190px] flex-col rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] p-4 sm:p-5"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <span className="grid size-10 place-items-center rounded-xl border border-[var(--app-line)] bg-[var(--app-hover)] text-[var(--app-text-soft)]">
                    <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10.5px] ${
                      connected
                        ? "border-[var(--app-line-strong)] text-[var(--app-text)]"
                        : "border-[var(--app-line)] text-[var(--app-muted)]"
                    }`}
                  >
                    {t(badge)}
                  </span>
                </div>
                <h2 className="m-0 text-[14px] font-semibold text-[var(--app-text)]">
                  {t(integration.name)}
                </h2>
                <p className="mb-4 mt-1.5 flex-1 text-[12.5px] leading-relaxed text-[var(--app-muted)]">
                  {status ? t(status.detail) : t(integration.description)}
                </p>

                {connected ? (
                  <button
                    type="button"
                    disabled={busyId === integration.id}
                    onClick={() => void disconnect(integration.id)}
                    className={dangerButtonClass}
                  >
                    <LogOut size={14} aria-hidden="true" />
                    {busyId === integration.id
                      ? t("Memutuskan...")
                      : t("Putuskan")}
                  </button>
                ) : !authReady ? (
                  <button
                    type="button"
                    disabled
                    className={actionButtonClass}
                  >
                    {t("Memeriksa...")}
                  </button>
                ) : !available ? (
                  <button
                    type="button"
                    disabled
                    title={t("Integrasi belum dikonfigurasi di server.")}
                    className={actionButtonClass}
                  >
                    {t("Belum dikonfigurasi")}
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                ) : !user ? (
                  <button
                    type="button"
                    onClick={goToSignIn}
                    className={actionButtonClass}
                  >
                    {t("Masuk untuk menghubungkan")}
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === integration.id}
                    onClick={() => void connect(integration.id)}
                    className={actionButtonClass}
                  >
                    {busyId === integration.id
                      ? t("Membuka halaman izin...")
                      : t("Hubungkan")}
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                )}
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
