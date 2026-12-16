"use client";

import { ArrowRight } from "lucide-react";
import {
  updatePreferences,
  type AppPreferences,
} from "../../lib/preferences";
import {
  PageHeader,
  Section,
  Segmented,
  ToggleRow,
  type Option,
} from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";
import { useTranslate } from "../../lib/i18n";

const SIZES: Option<AppPreferences["robotSize"]>[] = [
  { value: "small", label: "Kecil" },
  { value: "medium", label: "Sedang" },
  { value: "large", label: "Besar" },
];

const MOTIONS: Option<AppPreferences["robotMotion"]>[] = [
  { value: "lively", label: "Leluasa" },
  { value: "calm", label: "Tenang" },
];

export default function BrexaPage({
  preferences,
  onOpenAppearance,
}: {
  preferences: AppPreferences;
  onOpenAppearance: () => void;
}) {
  const t = useTranslate();
  return (
    <>
      <PageHeader
        title="Brexa"
        description="Asisten yang terbang di layar. Atur kapan ia muncul, bagaimana ia bergerak, dan seberapa sering ia menjelaskan."
        badge={preferences.robotEnabled ? "Aktif" : "Disembunyikan"}
      />

      <Section
        id="settings-brexa-kehadiran"
        title="Kehadiran"
        description="Tentukan apakah Brexa tampil dan menyapa saat aplikasi dibuka."
      >
        <ToggleRow
          title="Tampilkan Brexa"
          description="Saat dimatikan, robot disembunyikan. Penjelasan tetap bisa muncul lagi setelah dinyalakan."
          checked={preferences.robotEnabled}
          onCheckedChange={(robotEnabled) =>
            updatePreferences({ robotEnabled })
          }
        />
        <div className={styles.divider} />
        <ToggleRow
          title="Perkenalan otomatis"
          description="Brexa menyapa dan menjelaskan aplikasi sekali setiap halaman dibuka. Saat dimatikan, Brexa langsung berkeliling."
          checked={preferences.introEnabled}
          onCheckedChange={(introEnabled) =>
            updatePreferences({ introEnabled })
          }
        />
      </Section>

      <Section
        id="settings-brexa-perilaku"
        title="Perilaku"
        description="Kendali atas penjelasan dan reaksi Brexa."
      >
        <ToggleRow
          title="Penjelasan saat kursor di menu"
          description="Brexa mendekat dan menjelaskan fungsi menu yang sedang kamu tunjuk. Saat dimatikan, ia tetap terbang tanpa mendekat."
          checked={preferences.robotHints}
          onCheckedChange={(robotHints) =>
            updatePreferences({ robotHints })
          }
        />
        <div className={styles.divider} />
        <ToggleRow
          title="Reaksi saat Brexa disentuh"
          description="Kepala dan perut Brexa bisa diklik untuk memancing reaksi lucu. Matikan bila ingin robot yang tenang."
          checked={preferences.robotReactions}
          onCheckedChange={(robotReactions) =>
            updatePreferences({ robotReactions })
          }
        />
      </Section>

      <Section
        id="settings-brexa-bentuk"
        title="Ukuran & gerak"
        description="Sesuaikan Brexa dengan ruang layarmu."
      >
        <div className={`${styles.row} ${styles.rowStack}`}>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>{t("Ukuran Brexa")}</span>
            <span className={styles.rowDesc}>
              {t("Ukuran robot di layar, tanpa mengubah isi antarmuka.")}
            </span>
          </div>
          <Segmented
            name="robot-size"
            label={t("Ukuran Brexa")}
            value={preferences.robotSize}
            options={SIZES}
            onChange={(robotSize) => updatePreferences({ robotSize })}
          />
        </div>
        <div className={styles.divider} />
        <div className={`${styles.row} ${styles.rowStack}`}>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>{t("Gerak Brexa")}</span>
            <span className={styles.rowDesc}>
              {t(
                "Leluasa membuat Brexa terbang ke seluruh layar. Tenang membuat perpindahannya lebih pelan dan jarang."
              )}
            </span>
          </div>
          <Segmented
            name="robot-motion"
            label={t("Gerak Brexa")}
            value={preferences.robotMotion}
            options={MOTIONS}
            onChange={(robotMotion) => updatePreferences({ robotMotion })}
          />
        </div>
        <div className={styles.divider} />
        <div className={styles.actionRow}>
          <span className={styles.actionText}>
            {t("Opsi Kurangi animasi juga memaksa gerak Brexa menjadi tenang.")}
          </span>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={onOpenAppearance}
          >
            {t("Buka pengaturan animasi")}
            <ArrowRight size={14} strokeWidth={1.9} />
          </button>
        </div>
      </Section>
    </>
  );
}
