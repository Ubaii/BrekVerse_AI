"use client";

import { Check, Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { updatePreferences, type AppPreferences, type ThemeMode } from "../../lib/preferences";
import { writeSidebarCollapsed } from "../../lib/sidebar-preference";
import { useTranslate } from "../../lib/i18n";
import {
  PageHeader,
  Row,
  Section,
  Segmented,
  ToggleRow,
  type Option,
} from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";

const THEMES: { value: ThemeMode; label: string; icon: LucideIcon }[] = [
  { value: "system", label: "Default", icon: Monitor },
  { value: "light", label: "Terang", icon: Sun },
  { value: "dark", label: "Gelap", icon: Moon },
];

const CHAT_SIZES: Option<AppPreferences["chatTextSize"]>[] = [
  { value: "small", label: "Kecil" },
  { value: "medium", label: "Sedang" },
  { value: "large", label: "Besar" },
];

const CHAT_SIZE_PX: Record<AppPreferences["chatTextSize"], string> = {
  small: "13px",
  medium: "14.5px",
  large: "16.5px",
};

export default function AppearancePage({
  preferences,
  systemDark,
  sidebarCollapsed,
}: {
  preferences: AppPreferences;
  systemDark: boolean;
  sidebarCollapsed: boolean;
}) {
  const t = useTranslate();
  const themeSummary =
    preferences.theme === "light"
      ? t("Terang dipakai di semua halaman.")
      : preferences.theme === "dark"
        ? t("Gelap dipakai di semua halaman.")
        : t(`Mengikuti perangkat: ${systemDark ? "Gelap" : "Terang"}.`);

  return (
    <>
      <PageHeader
        title="Tampilan"
        description="Atur tema, ukuran teks, dan tata letak antarmuka. Perubahan langsung terlihat di seluruh aplikasi."
      />

      <Section
        id="settings-tema"
        title="Tema"
        description="Pilih tampilan yang paling nyaman untuk matamu."
      >
        <div className={styles.themeGroup} role="radiogroup" aria-label={t("Tema")}>
          {THEMES.map((theme) => {
            const Icon = theme.icon;
            const active = preferences.theme === theme.value;
            return (
              <label
                key={theme.value}
                className={styles.themeCard}
                data-active={active}
              >
                <input
                  className={styles.srOnly}
                  type="radio"
                  name="theme"
                  value={theme.value}
                  checked={active}
                  onChange={() => updatePreferences({ theme: theme.value })}
                />
                <span
                  className={styles.themePreview}
                  data-mode={theme.value}
                  aria-hidden="true"
                >
                  <span className={styles.themePreviewSide} />
                  <span className={styles.themePreviewMain}>
                    <span className={styles.themePreviewBar} />
                    <span
                      className={`${styles.themePreviewBar} ${styles.themePreviewBarShort}`}
                    />
                    <span className={styles.themePreviewBubble} />
                  </span>
                </span>
                <span className={styles.themeLabel}>
                  <Icon size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>{t(theme.label)}</span>
                  <Check
                    className={styles.themeCheck}
                    size={14}
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                </span>
              </label>
            );
          })}
        </div>
        <p className={styles.themeSummary}>{themeSummary}</p>
      </Section>

      <Section
        id="settings-tipografi"
        title="Tipografi"
        description="Ukuran teks hanya berlaku untuk percakapan, bukan menu."
      >
        <Row
          title="Ukuran teks chat"
          description="Mengubah besar pesan dan kotak ketik."
          stack
        >
          <Segmented
            name="chat-size"
            label="Ukuran teks chat"
            value={preferences.chatTextSize}
            options={CHAT_SIZES}
            onChange={(chatTextSize) => updatePreferences({ chatTextSize })}
          />
        </Row>
        <div className={styles.preview}>
          <span className={styles.previewLabel}>{t("Pratinjau")}</span>
          <p
            className={styles.previewBubble}
            style={{ fontSize: CHAT_SIZE_PX[preferences.chatTextSize] }}
          >
            {t("Teks percakapan akan tampil sebesar ini.")}
          </p>
        </div>
      </Section>

      <Section
        id="settings-tata-letak"
        title="Tata letak"
        description="Cara antarmuka menyesuaikan ruang layar."
      >
        <ToggleRow
          title="Sidebar ringkas"
          description="Menyempitkan sidebar menjadi ikon di layar lebar. Bisa dibuka lagi lewat tombol di dalam sidebar."
          checked={sidebarCollapsed}
          onCheckedChange={(collapsed) => writeSidebarCollapsed(collapsed)}
        />
        <div className={styles.divider} />
        <ToggleRow
          title="Kurangi animasi"
          description="Mematikan transisi dan animasi dekoratif. Gerak Brexa ikut dibuat lebih tenang."
          checked={preferences.reduceMotion}
          onCheckedChange={(reduceMotion) =>
            updatePreferences({ reduceMotion })
          }
        />
      </Section>
    </>
  );
}
