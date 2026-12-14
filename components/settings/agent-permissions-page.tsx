"use client";

import { Check, CircleHelp, ShieldCheck } from "lucide-react";
import { PageHeader, Section } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";
import { useTranslate } from "../../lib/i18n";

const APPROVAL_RULES = [
  "Jangan mengirim pesan atau membuat event eksternal tanpa persetujuan saat itu.",
  "Tinjau perubahan data sebelum tindakan dijalankan.",
  "Berhenti dan laporkan kegagalan jika sebuah tool tidak berhasil.",
];

export default function AgentPermissionsPage() {
  const t = useTranslate();
  return (
    <>
      <PageHeader
        title="Izin & persetujuan agent"
        description="Prinsip persetujuan untuk tindakan agent yang berdampak pada data atau layanan eksternal."
        badge="Backend belum tersedia"
      />

      <Section
        id="settings-agent-status"
        title="Status eksekusi"
        description="Pengaturan ini belum bisa mengendalikan eksekusi tool."
      >
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            <CircleHelp size={17} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>{t("Tool agent belum tersedia")}</span>
            <span className={styles.rowDesc}>
              {t(
                "Repository ini belum memiliki backend agent atau tool eksternal. Tidak ada tindakan yang bisa dijalankan dari halaman ini.",
              )}
            </span>
          </div>
          <span className={styles.badge}>{t("Tidak aktif")}</span>
        </div>
      </Section>

      <Section
        id="settings-agent-approval"
        title="Aturan persetujuan"
        description="Aturan berikut menjadi persyaratan saat eksekusi agent diimplementasikan."
      >
        <ul className={styles.ruleList}>
          {APPROVAL_RULES.map((rule) => (
            <li key={rule}>
              <Check size={14} strokeWidth={1.8} aria-hidden="true" />
              <span>{t(rule)}</span>
            </li>
          ))}
        </ul>
        <div className={styles.divider} />
        <p className={styles.note}>
          <ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />
          {t(
            "Persetujuan harus diminta saat tindakan dilakukan; pilihan di frontend saja tidak cukup untuk mengamankan tool.",
          )}
        </p>
      </Section>
    </>
  );
}
