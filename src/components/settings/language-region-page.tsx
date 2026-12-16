"use client";

import { useSyncExternalStore } from "react";
import { CalendarDays, Languages, MapPin } from "lucide-react";
import { updatePreferences, useAppPreferences } from "../../lib/preferences";
import { useTranslate } from "../../lib/i18n";
import { PageHeader, Section, Segmented } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";

function getRegionSnapshot(locale: string) {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  const today = new Intl.DateTimeFormat(locale, {
    dateStyle: "full",
    timeZone: timeZone || undefined,
  }).format(new Date());
  return `${timeZone}\n${today}`;
}

function subscribeRegion(onChange: () => void) {
  window.addEventListener("focus", onChange);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.removeEventListener("focus", onChange);
    document.removeEventListener("visibilitychange", onChange);
  };
}

export default function LanguageRegionPage() {
  const preferences = useAppPreferences();
  const t = useTranslate();
  const locale = preferences.language === "en" ? "en-US" : "id-ID";
  const region = useSyncExternalStore(
    subscribeRegion,
    () => getRegionSnapshot(locale),
    () => `${t("Memeriksa perangkat...")}\n`
  );
  const [timeZone, today] = region.split("\n");

  return (
    <>
      <PageHeader
        title={t("Bahasa & wilayah")}
        description={t(
          "Bahasa antarmuka dan format wilayah yang tersedia saat ini."
        )}
        badge={preferences.language === "en" ? "English" : "Indonesia"}
      />

      <Section
        id="settings-language-interface"
        title={t("Bahasa antarmuka")}
        description={t("Pilih bahasa yang dipakai di antarmuka.")}
      >
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            <Languages size={17} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>{t("Bahasa antarmuka")}</span>
            <span className={styles.rowDesc}>
              {preferences.language === "en" ? "English" : "Bahasa Indonesia"}
            </span>
          </div>
          <Segmented
            name="interface-language"
            label={t("Bahasa antarmuka")}
            value={preferences.language}
            options={[
              { value: "id", label: t("Bahasa Indonesia") },
              { value: "en", label: t("English (Inggris)") },
            ]}
            onChange={(language) => updatePreferences({ language })}
          />
        </div>
      </Section>

      <Section
        id="settings-language-region"
        title={t("Wilayah & waktu")}
        description={t(
          "Format tanggal mengikuti bahasa antarmuka dan zona waktu perangkat."
        )}
      >
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            <MapPin size={17} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>{t("Zona waktu perangkat")}</span>
            <span className={styles.rowDesc}>
              {timeZone || t("Tidak tersedia")}
            </span>
          </div>
        </div>
        <div className={styles.divider} />
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            <CalendarDays size={17} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>{t("Contoh format tanggal")}</span>
            <span className={styles.rowDesc}>
              {today || t("Menyiapkan contoh tanggal...")}
            </span>
          </div>
        </div>
      </Section>
    </>
  );
}
