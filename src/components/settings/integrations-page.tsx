"use client";

import {
  Grip,
  ShieldCheck,
} from "lucide-react";
import { PageHeader, Section } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";
import {
  INTEGRATIONS,
  INTEGRATION_RULES,
} from "../../lib/integrations";
import { useTranslate } from "../../lib/i18n";

export default function IntegrationsPage() {
  const t = useTranslate();
  return (
    <>
      <PageHeader
        title="Integrasi"
        description="Layanan yang direncanakan. Belum ada satu pun yang terhubung, jadi tidak ada tombol yang berpura-pura berhasil."
        badge="0 tersambung"
      />

      <Section
        id="settings-integrasi-layanan"
        title="Layanan"
        description="Tombol hubungkan baru aktif setelah backend integrasi tersedia."
      >
        {INTEGRATIONS.map((integration, index) => {
          const Icon = integration.icon;
          return (
            <div key={integration.name}>
              {index > 0 ? <div className={styles.divider} /> : null}
              <div className={styles.statusRow}>
                <span className={styles.statusIcon}>
                  <Icon size={17} strokeWidth={1.7} />
                </span>
                <div className={styles.rowText}>
                  <span className={styles.rowTitle}>{t(integration.name)}</span>
                  <span className={styles.rowDesc}>
                    {t(integration.description)}
                  </span>
                </div>
                <div className={styles.integrationAction}>
                  <span className={styles.badge}>{t("Belum tersedia")}</span>
                  <button
                    type="button"
                    className={styles.actionBtn}
                    disabled
                    title={t("Menunggu backend integrasi")}
                  >
                    {t("Hubungkan")}
                  </button>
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
            "Halaman Integrasi utama dan halaman Pengaturan ini membaca sumber status yang sama: belum ada koneksi nyata.",
          )}
        </p>
      </Section>
    </>
  );
}
