"use client";

import { MoveHorizontal } from "lucide-react";
import { updatePreferences, type AppPreferences } from "../../lib/preferences";
import { PageHeader, Section, ToggleRow } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";
import { useTranslate } from "../../lib/i18n";

export default function AccessibilityPage({
  preferences,
}: {
  preferences: AppPreferences;
}) {
  const t = useTranslate();
  return (
    <>
      <PageHeader
        title="Aksesibilitas"
        description="Tingkatkan keterbacaan dan kurangi gerakan antarmuka."
      />

      <Section
        id="settings-accessibility-contrast"
        title="Keterbacaan"
        description="Pilihan ini tersimpan di perangkat ini dan berlaku langsung."
      >
        <ToggleRow
          title="Kontras lebih tinggi"
          description="Memperjelas teks, garis pembatas, dan indikator fokus."
          checked={preferences.highContrast}
          onCheckedChange={(highContrast) =>
            updatePreferences({ highContrast })
          }
        />
        <div className={styles.divider} />
        <ToggleRow
          title="Garis bawah pada tautan"
          description="Membedakan tautan dari teks biasa dengan penanda tambahan."
          checked={preferences.underlineLinks}
          onCheckedChange={(underlineLinks) =>
            updatePreferences({ underlineLinks })
          }
        />
      </Section>

      <Section
        id="settings-accessibility-motion"
        title="Gerakan"
        description="Pengaturan gerak dapat ditemukan di halaman Tampilan."
      >
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            <MoveHorizontal size={17} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>{t("Kurangi animasi")}</span>
            <span className={styles.rowDesc}>
              {preferences.reduceMotion
                ? t("Aktif. Transisi dekoratif dan gerak Brexa dikurangi.")
                : t("Nonaktif. Kamu bisa mengaktifkannya di Pengaturan Tampilan.")}
            </span>
          </div>
          <span className={styles.badge}>
            {preferences.reduceMotion ? t("Aktif") : t("Nonaktif")}
          </span>
        </div>
      </Section>
    </>
  );
}
