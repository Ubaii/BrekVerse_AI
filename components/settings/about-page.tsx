"use client";

import { Bot, Code2, Info, Package, ShieldCheck } from "lucide-react";
import { PageHeader, Section } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";
import { useTranslate } from "../../lib/i18n";

const TECH = [
  { name: "Next.js", version: "16.5.1" },
  { name: "React", version: "19.3.1" },
  { name: "TypeScript", version: "5" },
  { name: "Tailwind CSS", version: "4.3.3" },
  { name: "Base UI", version: "1.9.0" },
  { name: "Three.js", version: "0.187.0" },
];

export default function AboutPage() {
  const t = useTranslate();
  return (
    <>
      <PageHeader
        title="Tentang"
        description="Informasi aplikasi, teknologi, dan status build yang sedang kamu buka."
        badge="Pratinjau"
      />

      <Section
        id="settings-tentang-aplikasi"
        title="Aplikasi"
        description="Identitas dan status singkat."
      >
        <div className={styles.aboutRow}>
          <span className={styles.statusIcon}>
            <Bot size={17} strokeWidth={1.7} />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>BrekVerse AI</span>
            <span className={styles.rowDesc}>
              Beyond AI. Into Intelligent Action.
            </span>
          </div>
        </div>
        <div className={styles.divider} />
        <div className={styles.aboutGrid}>
          <div>
            <span className={styles.aboutLabel}>{t("Versi")}</span>
            <span className={styles.aboutValue}>0.1.0</span>
          </div>
          <div>
            <span className={styles.aboutLabel}>{t("Status")}</span>
            <span className={styles.aboutValue}>{t("Frontend pratinjau")}</span>
          </div>
          <div>
            <span className={styles.aboutLabel}>{t("Backend")}</span>
            <span className={styles.aboutValue}>{t("Belum tersambung")}</span>
          </div>
        </div>
        <div className={styles.divider} />
        <div className={styles.aboutRow}>
          <span className={styles.statusIcon}>
            <Code2 size={17} strokeWidth={1.7} />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>{t("Dikembangkan oleh")}</span>
            <span className={styles.rowDesc}>Team Brekfamsnnx</span>
          </div>
        </div>
      </Section>

      <Section
        id="settings-tentang-teknologi"
        title="Teknologi"
        description="Versi yang benar-benar terpasang di proyek ini."
      >
        <div className={styles.techGrid}>
          {TECH.map((item) => (
            <div key={item.name} className={styles.techItem}>
              <span className={styles.techName}>
                <Package size={13} strokeWidth={1.8} aria-hidden="true" />
                {item.name}
              </span>
              <span className={styles.techVersion}>{item.version}</span>
            </div>
          ))}
        </div>
        <div className={styles.divider} />
        <p className={styles.note}>
          <Info size={14} strokeWidth={1.8} aria-hidden="true" />
          {t(
            "Halaman ini tidak mencantumkan layanan atau lisensi yang belum diverifikasi di repository.",
          )}
        </p>
      </Section>

      <Section
        id="settings-tentang-privasi"
        title="Privasi"
        description="Komitmen yang bisa kamu periksa sendiri."
      >
        <ul className={styles.ruleList}>
          <li>
            <ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />
            <span>{t("Preferensi hanya disimpan di perangkat ini.")}</span>
          </li>
          <li>
            <ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />
            <span>
              {t("Frontend tidak menyimpan kunci API maupun token layanan.")}
            </span>
          </li>
          <li>
            <ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />
            <span>
              {t(
                "Tindakan sensitif oleh agent harus disetujui pengguna saat itu juga.",
              )}
            </span>
          </li>
        </ul>
      </Section>
    </>
  );
}
