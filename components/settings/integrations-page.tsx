"use client";

import {
  CalendarDays,
  Grip,
  Mail,
  MessageCircle,
  NotebookText,
  ShieldCheck,
} from "lucide-react";
import { PageHeader, Section } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";

const INTEGRATIONS = [
  {
    name: "Google Calendar",
    description: "Menyinkronkan jadwal kuliah dan deadline ke kalender.",
    icon: CalendarDays,
  },
  {
    name: "Gmail",
    description: "Membaca dan mengirim email atas persetujuanmu.",
    icon: Mail,
  },
  {
    name: "WhatsApp",
    description: "Mengirim pengingat atau pesan ke kontak yang kamu pilih.",
    icon: MessageCircle,
  },
  {
    name: "Notion",
    description: "Menyimpan catatan dan ringkasan materi ke halaman Notion.",
    icon: NotebookText,
  },
];

const RULES = [
  "Setiap layanan meminta izin eksplisit sebelum data dibaca.",
  "Agent tidak mengirim pesan atau membuat event tanpa persetujuan saat itu.",
  "Akses bisa dicabut kapan saja; token tidak disimpan di frontend.",
  "Status koneksi hanya berubah setelah backend benar-benar terhubung.",
];

export default function IntegrationsPage() {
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
                  <span className={styles.rowTitle}>{integration.name}</span>
                  <span className={styles.rowDesc}>
                    {integration.description}
                  </span>
                </div>
                <div className={styles.integrationAction}>
                  <span className={styles.badge}>Belum tersedia</span>
                  <button
                    type="button"
                    className={styles.actionBtn}
                    disabled
                    title="Menunggu backend integrasi"
                  >
                    Hubungkan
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
          {RULES.map((rule) => (
            <li key={rule}>
              <ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
        <div className={styles.divider} />
        <p className={styles.note}>
          <Grip size={14} strokeWidth={1.8} aria-hidden="true" />
          Halaman Integrasi utama dan halaman Pengaturan ini membaca sumber
          status yang sama: belum ada koneksi nyata.
        </p>
      </Section>
    </>
  );
}
