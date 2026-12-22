"use client";

import { useEffect, useState } from "react";
import {
  Cpu,
  KeyRound,
  ListChecks,
  Plug,
  RefreshCw,
  Server,
  ShieldCheck,
} from "lucide-react";
import {
  fetchBackendHealth,
  probeAIGateway,
  type AIGatewayProbe,
  type HealthStatus,
} from "../../lib/api/backend";
import {
  updatePreferences,
  useAppPreferences,
  type ChatProvider,
} from "../../lib/preferences";
import { PageHeader, Row, Section } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";
import { useTranslate } from "../../lib/i18n";

type GuestGatewayAvailability = {
  openrouterAvailable: boolean;
  ninerouterAvailable: boolean;
  ninerouterModel: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isChatProvider(value: string): value is ChatProvider {
  return value === "auto" || value === "openrouter" || value === "ninerouter";
}

const STEPS = [
  "Jalankan backend agent dan hubungkan ke database.",
  "Konfigurasi NineRouter atau OpenRouter sebagai gateway model.",
  "Pilih mode chat di halaman Model AI.",
  "Aktifkan persetujuan pengguna untuk setiap tindakan sensitif.",
];

export default function ModelPage() {
  const t = useTranslate();
  const preferences = useAppPreferences();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checking, setChecking] = useState(true);
  const [guestGateways, setGuestGateways] =
    useState<GuestGatewayAvailability | null>(null);
  const [guestGatewayStatusError, setGuestGatewayStatusError] = useState(false);
  const [gatewayProbe, setGatewayProbe] = useState<AIGatewayProbe | null>(null);
  const [probingGateway, setProbingGateway] = useState(false);

  const checkBackend = () => {
    setChecking(true);
    fetchBackendHealth()
      .then((data) => setHealth(data))
      .catch(() => setHealth(null))
      .finally(() => setChecking(false));
  };

  const checkGateway = () => {
    setProbingGateway(true);
    probeAIGateway()
      .then((data) => setGatewayProbe(data))
      .catch(() => setGatewayProbe({
        connected: false,
        provider: null,
        model: health?.ai_model || "",
        message: "Tidak dapat menghubungi backend.",
      }))
      .finally(() => setProbingGateway(false));
  };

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

  useEffect(() => {
    if (!health?.ai_gateway_configured) return;
    let cancelled = false;
    probeAIGateway()
      .then((data) => {
        if (!cancelled) setGatewayProbe(data);
      })
      .catch(() => {
        if (!cancelled) setGatewayProbe({
          connected: false,
          provider: null,
          model: health.ai_model,
          message: "Tidak dapat menghubungi backend.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [health?.ai_gateway_configured, health?.ai_model]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/chat", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Gagal memeriksa gateway chat.");
        const data: unknown = await response.json();
        if (
          !isRecord(data) ||
          typeof data.openrouterAvailable !== "boolean" ||
          typeof data.ninerouterAvailable !== "boolean" ||
          (typeof data.ninerouterModel !== "string" &&
            data.ninerouterModel !== null)
        ) {
          throw new Error("Status gateway chat tidak valid.");
        }
        return {
          openrouterAvailable: data.openrouterAvailable,
          ninerouterAvailable: data.ninerouterAvailable,
          ninerouterModel: data.ninerouterModel,
        };
      })
      .then((availability) => {
        if (!cancelled) setGuestGateways(availability);
      })
      .catch(() => {
        if (!cancelled) setGuestGatewayStatusError(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const openrouterAvailable = Boolean(
    health?.openrouter_configured || guestGateways?.openrouterAvailable,
  );
  const ninerouterAvailable = Boolean(
    health?.ninerouter_configured || guestGateways?.ninerouterAvailable,
  );
  const ninerouterModel = health?.ninerouter_configured
    ? health.ai_model
    : guestGateways?.ninerouterModel || "gh/gpt-4.1";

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
      status: probingGateway
        ? "Menguji..."
        : gatewayProbe
          ? gatewayProbe.connected
            ? `Terhubung (${gatewayProbe.provider === "ninerouter" ? "NineRouter" : "OpenRouter"})`
            : "Tidak dapat dipanggil"
          : checking
            ? "Memeriksa..."
            : health?.ai_gateway_configured
              ? "Terkonfigurasi - belum diuji"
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
    : probingGateway
      ? "Menguji..."
      : gatewayProbe?.connected
        ? "Terhubung"
        : health?.ai_gateway_configured
      ? "Aktif"
      : health
        ? "Menunggu API key"
        : "Belum aktif";

  return (
    <>
      <PageHeader
        title="Model AI"
        description="Pilih gateway chat dan periksa koneksi model. Kunci API tetap disimpan di server."
        badge={pageBadge}
      />

      <Section
        id="settings-model-pilihan"
        title="Pilihan model chat"
        description="Pilihan ini tersimpan di perangkat ini dan digunakan saat mengirim chat."
      >
        <Row
          title="Mode AI"
          description="Otomatis mencoba NineRouter lebih dulu lalu OpenRouter sebagai cadangan, untuk chat tamu maupun setelah masuk."
        >
          <select
            aria-label={t("Mode AI")}
            value={preferences.chatProvider}
            onChange={(event) => {
              const provider = event.currentTarget.value;
              if (isChatProvider(provider)) {
                updatePreferences({ chatProvider: provider });
              }
            }}
            className="max-w-[min(100%,260px)] rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-hover)] px-3 py-2 text-[12px] text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
          >
            <option value="auto">{t("Otomatis")}</option>
            <option value="openrouter" disabled={!openrouterAvailable}>
              {t("OpenRouter Free")}
              {!openrouterAvailable
                ? ` — ${t("Konfigurasi belum lengkap")}`
                : ""}
            </option>
            <option value="ninerouter" disabled={!ninerouterAvailable}>
              {`NineRouter — ${ninerouterModel}${
                ninerouterAvailable
                  ? ""
                  : ` — ${t("Konfigurasi belum lengkap")}`
              }`}
            </option>
          </select>
        </Row>
        <p className={styles.inlineNote}>
          {t(
            "Chat tamu memakai konfigurasi .env.local; chat setelah masuk memakai konfigurasi backend/.env. Opsi NineRouter aktif setelah URL, API key, dan model tersedia.",
          )}
        </p>
        {guestGatewayStatusError ? (
          <p className={styles.notice} role="status">
            {t("Status opsi chat tamu tidak dapat diperiksa.")}
          </p>
        ) : null}
      </Section>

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
        <div className={styles.divider} />
        <div className={styles.actionRow}>
          <span className={styles.actionText}>
            {gatewayProbe
              ? gatewayProbe.message
              : "Uji koneksi dengan mengirim permintaan kecil ke model."}
          </span>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={() => {
              checkBackend();
              checkGateway();
            }}
            disabled={checking || probingGateway}
          >
            <RefreshCw
              size={13}
              strokeWidth={1.8}
              className={probingGateway ? "animate-spin" : undefined}
            />
            {probingGateway ? "Menguji..." : "Periksa koneksi"}
          </button>
        </div>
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
            "Frontend tidak menyimpan kunci API dan tidak memanggil penyedia model secara langsung. Chat setelah masuk melewati backend; chat tamu melewati route server dengan gateway yang dipilih.",
          )}
        </p>
      </Section>
    </>
  );
}
