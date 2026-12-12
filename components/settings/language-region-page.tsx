"use client";

import { useSyncExternalStore } from "react";
import { CalendarDays, Languages, MapPin } from "lucide-react";
import { PageHeader, Section } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";

function getRegionSnapshot() {
  const timeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || "Tidak tersedia";
  const today = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeZone: timeZone === "Tidak tersedia" ? undefined : timeZone,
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
  const region = useSyncExternalStore(
    subscribeRegion,
    getRegionSnapshot,
    () => "Memeriksa perangkat...\n"
  );
  const [timeZone, today] = region.split("\n");

  return (
    <>
      <PageHeader
        title="Bahasa & wilayah"
        description="Bahasa antarmuka dan format wilayah yang tersedia saat ini."
        badge="Indonesia"
      />

      <Section
        id="settings-language-interface"
        title="Bahasa antarmuka"
        description="Aplikasi saat ini menggunakan Bahasa Indonesia."
      >
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            <Languages size={17} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>Bahasa Indonesia</span>
            <span className={styles.rowDesc}>
              Terjemahan ke bahasa lain belum tersedia.
            </span>
          </div>
          <span className={`${styles.badge} ${styles.badgeOk}`}>Aktif</span>
        </div>
      </Section>

      <Section
        id="settings-language-region"
        title="Wilayah & waktu"
        description="Informasi format tanggal mengikuti locale Indonesia dan zona waktu perangkat."
      >
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            <MapPin size={17} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>Zona waktu perangkat</span>
            <span className={styles.rowDesc}>{timeZone}</span>
          </div>
        </div>
        <div className={styles.divider} />
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            <CalendarDays size={17} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>Contoh format tanggal</span>
            <span className={styles.rowDesc}>
              {today || "Menyiapkan contoh tanggal..."}
            </span>
          </div>
        </div>
      </Section>
    </>
  );
}
