"use client";

import { Cpu, KeyRound, ListChecks, Plug, Server, ShieldCheck } from "lucide-react";
import { PageHeader, Section } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";
import { useTranslate } from "../../lib/i18n";

const REQUIREMENTS = [
  {
    icon: Server,
    title: "Backend agent",
    description: "FastAPI dan LangGraph untuk merencanakan serta menjalankan tool.",
    status: "Belum berjalan",
  },
  {
    icon: Plug,
    title: "Gateway agent 9Router",
    description: "Untuk alur agent; chat teks saat ini memakai OpenRouter.",
    status: "Belum dikonfigurasi",
  },
  {
    icon: KeyRound,
    title: "Kunci API",
    description: "Disimpan sebagai environment variable di sisi server.",
    status: "Belum ada",
  },
  {
    icon: Cpu,
    title: "Model default",
    description: "Model yang dipakai chat dan agent setelah gateway aktif.",
    status: "Belum dipilih",
  },
  {
    icon: ShieldCheck,
    title: "Persetujuan tool",
    description: "Human-in-the-loop sebelum tindakan yang mengubah data.",
    status: "Belum tersedia",
  },
];

const STEPS = [
  "Jalankan backend agent dan hubungkan ke database.",
  "Konfigurasi 9Router sebagai gateway untuk alur agent.",
  "Pilih model default lewat backend, bukan dari frontend.",
  "Aktifkan persetujuan pengguna untuk setiap tindakan sensitif.",
];

export default function ModelPage() {
  const t = useTranslate();
  return (
    <>
      <PageHeader
        title="Model AI"
        description="Status koneksi model yang dipakai agent. Halaman ini hanya menampilkan kondisi nyata, bukan pilihan yang belum bisa dipakai."
        badge="Belum aktif"
      />

      <Section
        id="settings-model-koneksi"
        title="Koneksi"
        description="Semua komponen ini masih menunggu implementasi backend."
      >
        {REQUIREMENTS.map((item, index) => {
          const Icon = item.icon;
          return (
            <div key={item.title}>
              {index > 0 ? <div className={styles.divider} /> : null}
              <div className={styles.statusRow}>
                <span className={styles.statusIcon}>
                  <Icon size={17} strokeWidth={1.7} />
                </span>
                <div className={styles.rowText}>
                  <span className={styles.rowTitle}>{t(item.title)}</span>
                  <span className={styles.rowDesc}>{t(item.description)}</span>
                </div>
                <span className={styles.badge}>{t(item.status)}</span>
              </div>
            </div>
          );
        })}
      </Section>

      <Section
        id="settings-model-urutan"
        title="Urutan aktivasi"
        description="Langkah yang harus selesai sebelum chat bisa dibalas AI."
      >
        <ol className={styles.steps}>
          {STEPS.map((step, index) => (
            <li key={step}>
              <span className={styles.stepNumber}>{index + 1}</span>
              <span>{t(step)}</span>
            </li>
          ))}
        </ol>
        <div className={styles.divider} />
        <p className={styles.note}>
          <ListChecks size={14} strokeWidth={1.8} aria-hidden="true" />
          {t(
            "Chat teks memakai OpenRouter melalui route server; kunci API tidak dikirim ke browser. Backend agent dan tindakan tool masih belum tersedia.",
          )}
        </p>
      </Section>
    </>
  );
}
