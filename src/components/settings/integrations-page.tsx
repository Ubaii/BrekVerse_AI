"use client";

import { Grip, ShieldCheck } from "lucide-react";
import { PageHeader, Section } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";
import { INTEGRATIONS, INTEGRATION_RULES } from "../../lib/integrations";
import { useTranslate } from "../../lib/i18n";
import { useIntegrations } from "../integrations/use-integrations";

export default function IntegrationsPage() {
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

  const badge = loadFailed
    ? t("Backend belum terhubung")
    : statuses === null
      ? t("Memeriksa...")
      : connectedCount > 0
        ? t("{count} terhubung").replace("{count}", String(connectedCount))
        : t("{count} siap dihubungkan").replace(
            "{count}",
            String(availableCount),
          );

  return (
    <>
      <PageHeader
        title="Integrasi"
        description="Hubungkan Google Calendar, Gmail, dan Notion dengan izin eksplisit. Status koneksi dibaca langsung dari backend."
        badge={badge}
      />

      <Section
        id="settings-integrasi-layanan"
        title="Layanan"
        description="Token OAuth disimpan hanya di server dan dapat dihapus dengan memutuskan koneksi."
      >
        {loadFailed ? (
          <p className={styles.note} role="alert">
            {t(
              "Status integrasi belum dapat dimuat dari backend. Pastikan server FastAPI berjalan.",
            )}
          </p>
        ) : null}
        {notice ? (
          <p
            className={styles.note}
            role={noticeIsError ? "alert" : "status"}
          >
            {t(notice)}
          </p>
        ) : null}
        {INTEGRATIONS.map((integration, index) => {
          const Icon = integration.icon;
          const status = statuses?.[integration.id];
          const connected = Boolean(status?.connected);
          const available = Boolean(status?.available);
          const statusLabel =
            statuses === null && !loadFailed
              ? "Memeriksa..."
              : !status
                ? loadFailed
                  ? "Tidak diketahui"
                  : "Belum tersedia"
                : connected
                  ? "Terhubung"
                  : available
                    ? "Siap dihubungkan"
                    : "Belum dikonfigurasi";
          return (
            <div key={integration.id}>
              {index > 0 || loadFailed || notice ? (
                <div className={styles.divider} />
              ) : null}
              <div className={styles.statusRow}>
                <span className={styles.statusIcon}>
                  <Icon size={17} strokeWidth={1.7} />
                </span>
                <div className={styles.rowText}>
                  <span className={styles.rowTitle}>{t(integration.name)}</span>
                  <span className={styles.rowDesc}>
                    {status ? t(status.detail) : t(integration.description)}
                  </span>
                </div>
                <div className={styles.integrationAction}>
                  <span
                    className={`${styles.badge} ${
                      connected ? styles.badgeOk : ""
                    }`}
                  >
                    {t(statusLabel)}
                  </span>
                  {connected ? (
                    <button
                      type="button"
                      disabled={busyId === integration.id}
                      onClick={() => void disconnect(integration.id)}
                      className={`${styles.actionBtn} ${styles.actionDanger}`}
                    >
                      {busyId === integration.id
                        ? t("Memutuskan...")
                        : t("Putuskan")}
                    </button>
                  ) : !available ? null : !authReady ? (
                    <button
                      type="button"
                      disabled
                      className={styles.actionBtn}
                    >
                      {t("Memeriksa...")}
                    </button>
                  ) : !user ? (
                    <button
                      type="button"
                      className={styles.actionBtn}
                      onClick={goToSignIn}
                    >
                      {t("Masuk untuk menghubungkan")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === integration.id}
                      className={styles.actionBtn}
                      onClick={() => void connect(integration.id)}
                    >
                      {busyId === integration.id
                        ? t("Membuka halaman izin...")
                        : t("Hubungkan")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </Section>

      <Section
        id="settings-integrasi-aturan"
        title="Aturan persetujuan"
        description="Prinsip yang berlaku untuk semua integrasi."
      >
        <ul className={styles.ruleList}>
          {INTEGRATION_RULES.map((rule) => (
            <li key={rule}>
              <ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />
              <span>{t(rule)}</span>
            </li>
          ))}
        </ul>
        <div className={styles.divider} />
        <p className={styles.note}>
          <Grip size={14} strokeWidth={1.8} aria-hidden="true" />
          {t(
            "Tombol Hubungkan membuka halaman izin resmi penyedia layanan.",
          )}
        </p>
      </Section>
    </>
  );
}
