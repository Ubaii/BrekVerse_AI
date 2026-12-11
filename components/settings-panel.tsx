"use client";

import { useState } from "react";
import {
  Bot,
  CalendarDays,
  Check,
  Cpu,
  Database,
  Info,
  Mail,
  MessageCircle,
  Monitor,
  Moon,
  NotebookText,
  Plug,
  RotateCcw,
  ShieldCheck,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  updatePreferences,
  useAppPreferences,
  type RobotMotion,
  type RobotSize,
  type ThemeMode,
} from "../lib/preferences";
import styles from "./settings-panel.module.css";

type Option<T extends string> = {
  value: T;
  label: string;
  icon?: LucideIcon;
};

const THEME_OPTIONS: Option<ThemeMode>[] = [
  { value: "system", label: "Default", icon: Monitor },
  { value: "light", label: "Terang", icon: Sun },
  { value: "dark", label: "Gelap", icon: Moon },
];

const SIZE_OPTIONS: Option<RobotSize>[] = [
  { value: "small", label: "Kecil" },
  { value: "medium", label: "Sedang" },
  { value: "large", label: "Besar" },
];

const MOTION_OPTIONS: Option<RobotMotion>[] = [
  { value: "lively", label: "Leluasa" },
  { value: "calm", label: "Tenang" },
];

const INTEGRATIONS: {
  name: string;
  description: string;
  icon: LucideIcon;
}[] = [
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

function Segmented<T extends string>({
  name,
  label,
  value,
  options,
  onChange,
}: {
  name: string;
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div className={styles.segment} role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const Icon = option.icon;
        const active = value === option.value;
        return (
          <label
            key={option.value}
            className={styles.segmentOption}
            data-active={active}
          >
            <input
              className={styles.srOnly}
              type="radio"
              name={name}
              value={option.value}
              checked={active}
              onChange={() => onChange(option.value)}
            />
            {Icon ? <Icon size={14} strokeWidth={1.8} aria-hidden="true" /> : null}
            <span>{option.label}</span>
          </label>
        );
      })}
    </div>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onCheckedChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className={styles.row}>
      <div className={styles.rowText}>
        <span className={styles.rowTitle}>{title}</span>
        <span className={styles.rowDesc}>{description}</span>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-label={title}
      />
    </div>
  );
}

type SettingsPanelProps = {
  onResetPreferences: () => void;
};

export default function SettingsPanel({
  onResetPreferences,
}: SettingsPanelProps) {
  const preferences = useAppPreferences();
  const [notice, setNotice] = useState<string | null>(null);

  const reset = () => {
    onResetPreferences();
    setNotice("Preferensi dikembalikan ke bawaan. Tema mengikuti sistem.");
  };

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <header className={styles.intro}>
          <h1 className={styles.introTitle}>Sesuaikan BrekVerse</h1>
          <p className={styles.introText}>
            Semua perubahan langsung diterapkan dan disimpan di perangkat ini.
            Tidak ada data yang dikirim ke server karena backend belum tersambung.
          </p>
        </header>

        <section className={styles.section} aria-labelledby="settings-tampilan">
          <div className={styles.sectionHead}>
            <h2 id="settings-tampilan">Tampilan</h2>
            <p>Tema dan animasi antarmuka.</p>
          </div>
          <div className={styles.card}>
            <div className={`${styles.row} ${styles.rowStack}`}>
              <div className={styles.rowText}>
                <span className={styles.rowTitle}>Tema</span>
                <span className={styles.rowDesc}>
                  Default mengikuti pengaturan terang atau gelap dari perangkatmu.
                </span>
              </div>
              <Segmented
                name="theme"
                label="Tema"
                value={preferences.theme}
                options={THEME_OPTIONS}
                onChange={(theme) => {
                  updatePreferences({ theme });
                  setNotice(null);
                }}
              />
            </div>
            <div className={styles.divider} />
            <ToggleRow
              title="Kurangi animasi"
              description="Mematikan transisi dan animasi dekoratif. Gerak Brexa ikut dibuat lebih tenang."
              checked={preferences.reduceMotion}
              onCheckedChange={(reduceMotion) =>
                updatePreferences({ reduceMotion })
              }
            />
          </div>
        </section>

        <section className={styles.section} aria-labelledby="settings-brexa">
          <div className={styles.sectionHead}>
            <h2 id="settings-brexa">Brexa</h2>
            <p>Atur asisten yang terbang di layar.</p>
          </div>
          <div className={styles.card}>
            <ToggleRow
              title="Tampilkan Brexa"
              description="Saat dimatikan, robot disembunyikan. Penjelasan tetap bisa muncul lagi setelah dinyalakan."
              checked={preferences.robotEnabled}
              onCheckedChange={(robotEnabled) =>
                updatePreferences({ robotEnabled })
              }
            />
            <div className={styles.divider} />
            <div className={`${styles.row} ${styles.rowStack}`}>
              <div className={styles.rowText}>
                <span className={styles.rowTitle}>Ukuran Brexa</span>
                <span className={styles.rowDesc}>
                  Ukuran robot di layar, tanpa mengubah isi antarmuka.
                </span>
              </div>
              <Segmented
                name="robot-size"
                label="Ukuran Brexa"
                value={preferences.robotSize}
                options={SIZE_OPTIONS}
                onChange={(robotSize) => updatePreferences({ robotSize })}
              />
            </div>
            <div className={styles.divider} />
            <div className={`${styles.row} ${styles.rowStack}`}>
              <div className={styles.rowText}>
                <span className={styles.rowTitle}>Gerak Brexa</span>
                <span className={styles.rowDesc}>
                  Leluasa membuat Brexa terbang ke seluruh layar. Tenang membuat
                  perpindahannya lebih pelan dan jarang.
                </span>
              </div>
              <Segmented
                name="robot-motion"
                label="Gerak Brexa"
                value={preferences.robotMotion}
                options={MOTION_OPTIONS}
                onChange={(robotMotion) => updatePreferences({ robotMotion })}
              />
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="settings-model">
          <div className={styles.sectionHead}>
            <h2 id="settings-model">Model AI</h2>
            <p>Status koneksi model yang dipakai agent.</p>
          </div>
          <div className={styles.card}>
            <div className={styles.statusRow}>
              <span className={styles.statusIcon}>
                <Cpu size={17} strokeWidth={1.7} />
              </span>
              <div className={styles.rowText}>
                <span className={styles.rowTitle}>Model aktif</span>
                <span className={styles.rowDesc}>Belum ada model yang dipilih.</span>
              </div>
              <span className={styles.badge}>Belum tersedia</span>
            </div>
            <div className={styles.divider} />
            <div className={styles.statusRow}>
              <span className={styles.statusIcon}>
                <Plug size={17} strokeWidth={1.7} />
              </span>
              <div className={styles.rowText}>
                <span className={styles.rowTitle}>Gateway</span>
                <span className={styles.rowDesc}>
                  9Router sebagai gerbang model belum dikonfigurasi.
                </span>
              </div>
              <span className={styles.badge}>Belum tersambung</span>
            </div>
            <div className={styles.divider} />
            <p className={styles.note}>
              Pemilihan model dan penyimpanan kunci API menunggu backend agent.
              Halaman ini tidak menyamar sebagai fitur yang sudah aktif.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="settings-integrasi">
          <div className={styles.sectionHead}>
            <h2 id="settings-integrasi">Integrasi</h2>
            <p>Layanan yang direncanakan, belum ada yang terhubung.</p>
          </div>
          <div className={styles.card}>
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
                    <span className={styles.badge}>Belum tersambung</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="settings-data">
          <div className={styles.sectionHead}>
            <h2 id="settings-data">Privasi &amp; data</h2>
            <p>Kendali atas preferensi yang tersimpan di browser.</p>
          </div>
          <div className={styles.card}>
            <div className={styles.statusRow}>
              <span className={styles.statusIcon}>
                <Database size={17} strokeWidth={1.7} />
              </span>
              <div className={styles.rowText}>
                <span className={styles.rowTitle}>Preferensi lokal</span>
                <span className={styles.rowDesc}>
                  Tema, ukuran, dan gerak robot disimpan di localStorage
                  perangkat ini.
                </span>
              </div>
              <span className={`${styles.badge} ${styles.badgeOk}`}>
                <Check size={12} strokeWidth={2.4} aria-hidden="true" />
                Aktif
              </span>
            </div>
            <div className={styles.divider} />
            <div className={styles.statusRow}>
              <span className={styles.statusIcon}>
                <ShieldCheck size={17} strokeWidth={1.7} />
              </span>
              <div className={styles.rowText}>
                <span className={styles.rowTitle}>Riwayat chat</span>
                <span className={styles.rowDesc}>
                  Pesan belum disimpan. Riwayat hanya ada selama halaman terbuka.
                </span>
              </div>
              <span className={styles.badge}>Belum tersimpan</span>
            </div>
            <div className={styles.divider} />
            <div className={`${styles.row} ${styles.rowStack}`}>
              <div className={styles.rowText}>
                <span className={styles.rowTitle}>Kembalikan preferensi</span>
                <span className={styles.rowDesc}>
                  Menghapus tema, ukuran, dan gerak yang tersimpan.
                </span>
              </div>
              <button type="button" className={styles.resetBtn} onClick={reset}>
                <RotateCcw size={14} strokeWidth={1.9} />
                Reset ke bawaan
              </button>
            </div>
            {notice ? (
              <p className={styles.notice} role="status">
                {notice}
              </p>
            ) : null}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="settings-tentang">
          <div className={styles.sectionHead}>
            <h2 id="settings-tentang">Tentang</h2>
            <p>Informasi build yang sedang kamu buka.</p>
          </div>
          <div className={styles.card}>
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
                <span className={styles.aboutLabel}>Versi</span>
                <span className={styles.aboutValue}>0.1.0</span>
              </div>
              <div>
                <span className={styles.aboutLabel}>Status</span>
                <span className={styles.aboutValue}>Frontend pratinjau</span>
              </div>
              <div>
                <span className={styles.aboutLabel}>Backend</span>
                <span className={styles.aboutValue}>Belum tersambung</span>
              </div>
            </div>
            <div className={styles.divider} />
            <p className={styles.note}>
              <Info size={14} strokeWidth={1.8} aria-hidden="true" />
              Tampilan ini mengutamakan status yang jujur: fitur yang belum punya
              backend ditandai jelas, bukan diisi data palsu.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
