"use client";

import { useEffect, useState } from "react";
import {
  Cpu,
  KeyRound,
  ListChecks,
  Plug,
  Server,
  ShieldCheck,
} from "lucide-react";
import {
  fetchBackendHealth,
  type HealthStatus,
} from "../../lib/api/backend";
import { PageHeader, Section } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";
import { useTranslate } from "../../lib/i18n";

const STEPS = [
  "Jalankan backend agent dan hubungkan ke database.",
  "Konfigurasi NineRouter atau OpenRouter sebagai gateway model.",
  "Pilih model default lewat backend, bukan dari frontend.",
  "Aktifkan persetujuan pengguna untuk setiap tindakan sensitif.",
];

export default function ModelPage() {
  const t = useTranslate();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchBackendHealth()
      .then((data) => {
        if (!cancelled) setHealth(data);
      })
      .catch(() => {
        if (!cancelled) setHealth(null);
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const requirements = [
    {
      icon: Server,
      title: "Backend agent",
      description:
        "FastAPI dan LangGraph untuk merencanakan serta menjalankan tool.",
      status: checking
        ? "Memeriksa..."
        : health
          ? "Berjalan"
          : "Belum berjalan",
    },
    {
      icon: Plug,
      title: "Gateway AI (NineRouter / OpenRouter)",
      description: "Gateway model melalui backend FastAPI (NineRouter utama, OpenRouter fallback).",
      status: checking
        ? "Memeriksa..."
        : health?.ai_gateway_configured
          ? "Terkonfigurasi"
          : "Belum dikonfigurasi",
    },
    {
      icon: KeyRound,
      title: "Kunci API",
      description: "Disimpan sebagai environment variable di sisi server.",
      status: checking
        ? "Memeriksa..."
        : health?.ai_gateway_configured
          ? "Tersimpan di backend"
          : "Belum ada",
    },
    {
      icon: Cpu,
      title: "Model default",
      description: "Model yang dipakai chat dan agent setelah gateway aktif.",
      status: checking
        ? "Memeriksa..."
        : health?.ai_model || "nvidia/nemotron-3-ultra-550b-a55b:free",
    },
    {
      icon: ShieldCheck,
      title: "Persetujuan tool",
      description: "Human-in-the-loop sebelum tindakan yang mengubah data.",
      status: checking
        ? "Memeriksa..."
        : health?.langgraph_ready
          ? "Aktif (Human-in-the-Loop)"
          : "Belum tersedia",
    },
  ];

  const pageBadge = checking
    ? "Memeriksa..."
    : health?.ai_gateway_configured
      ? "Aktif"
      : health
        ? "Menunggu API key"
        : "Belum aktif";

  return (
    <>
      <PageHeader
        title="Model AI"
        description="Status koneksi model yang dipakai agent. Halaman ini hanya menampilkan kondisi nyata, bukan pilihan yang belum bisa dipakai."
        badge={pageBadge}
      />

      <Section
        id="settings-model-koneksi"
        title="Koneksi"
        description="Status langsung dari endpoint kesehatan backend."
      >
        {requirements.map((item, index) => {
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
            "Frontend tidak menyimpan kunci API dan tidak memanggil penyedia model secara langsung. Lalu lintas agent melewati backend (NineRouter/OpenRouter) dan chat tamu melewati route server OpenRouter.",
          )}
        </p>
      </Section>
    </>
  );
}
