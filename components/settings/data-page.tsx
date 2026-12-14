"use client";

import { useState } from "react";
import {
  Check,
  Database,
  Download,
  Eraser,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { clearChatDraft } from "../../lib/chat-draft";
import { PageHeader, Section, formatBytes } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";
import { useTranslate } from "../../lib/i18n";

const STORAGE_ROWS = [
  {
    key: "preferences",
    label: "Preferensi aplikasi",
    description: "Tema, chat, Brexa, dan pilihan lain.",
  },
  {
    key: "sidebar",
    label: "Lebar sidebar",
    description: "Apakah sidebar ditampilkan ringkas.",
  },
  {
    key: "draft",
    label: "Draf chat",
    description: "Teks yang belum kamu kirim.",
  },
] as const;

export default function DataPage({
  preferencesBytes,
  sidebarBytes,
  draftBytes,
  notice,
  confirmReset,
  onExport,
  onReset,
}: {
  preferencesBytes: number;
  sidebarBytes: number;
  draftBytes: number;
  notice: string | null;
  confirmReset: boolean;
  onExport: () => void;
  onReset: () => void;
}) {
  const t = useTranslate();
  const [cleared, setCleared] = useState(false);
  const bytes: Record<(typeof STORAGE_ROWS)[number]["key"], number> = {
    preferences: preferencesBytes,
    sidebar: sidebarBytes,
    draft: draftBytes,
  };
  const total = preferencesBytes + sidebarBytes + draftBytes;

  const clearDraft = () => {
    clearChatDraft();
    setCleared(true);
  };

  return (
    <>
      <PageHeader
        title="Privasi & data"
        description="Lihat apa saja yang disimpan di perangkat ini, ekspor preferensimu, atau kembalikan semuanya ke bawaan."
        badge={`${formatBytes(total)} ${t("lokal")}`}
      />

      <Section
        id="settings-data-storage"
        title="Penyimpanan lokal"
        description="Semua data pengaturan berada di localStorage browser ini."
      >
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            <Database size={17} strokeWidth={1.7} />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>{t("Total terpakai")}</span>
            <span className={styles.rowDesc}>
              {t("Dihitung dari kunci milik BrekVerse AI saja.")}
            </span>
          </div>
          <span className={`${styles.badge} ${styles.badgeOk}`}>
            <Check size={12} strokeWidth={2.4} aria-hidden="true" />
            {formatBytes(total)}
          </span>
        </div>
        {STORAGE_ROWS.map((row) => (
          <div key={row.key}>
            <div className={styles.divider} />
            <div className={styles.dataRow}>
              <div className={styles.rowText}>
                <span className={styles.rowTitle}>{t(row.label)}</span>
                <span className={styles.rowDesc}>{t(row.description)}</span>
              </div>
              <span className={styles.sizeValue}>{formatBytes(bytes[row.key])}</span>
            </div>
          </div>
        ))}
      </Section>

      <Section
        id="settings-data-actions"
        title="Tindakan"
        description="Ekspor untuk cadangan, atau mulai ulang dari pengaturan bawaan."
      >
        <div className={styles.actionRow}>
          <button type="button" className={styles.actionBtn} onClick={onExport}>
            <Download size={14} strokeWidth={1.9} />
            {t("Ekspor preferensi")}
          </button>
          <button
            type="button"
            className={`${styles.actionBtn} ${styles.actionDanger}`}
            onClick={onReset}
          >
            <RotateCcw size={14} strokeWidth={1.9} />
            {confirmReset ? t("Yakin? Klik lagi") : t("Reset ke bawaan")}
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={clearDraft}
            disabled={draftBytes === 0}
          >
            <Eraser size={14} strokeWidth={1.9} />
            {t("Hapus draf")}
          </button>
        </div>
        <p className={styles.actionHint}>
          {t(
            "Reset mengembalikan tema, chat, Brexa, sidebar, dan menghapus draf tersimpan. Ekspor menghasilkan berkas JSON berisi pilihanmu saat ini."
          )}
        </p>
        {notice ? (
          <p className={styles.notice} role="status">
            {notice}
          </p>
        ) : null}
        {cleared ? (
          <p className={styles.inlineNote} role="status">
            {t("Draf chat dihapus dari perangkat ini.")}
          </p>
        ) : null}
      </Section>

      <Section
        id="settings-data-riwayat"
        title="Riwayat & dokumen"
        description="Status penyimpanan data yang lebih besar."
      >
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            <ShieldCheck size={17} strokeWidth={1.7} />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>{t("Riwayat chat")}</span>
            <span className={styles.rowDesc}>
              {t("Pesan belum disimpan. Riwayat hanya ada selama halaman terbuka.")}
            </span>
          </div>
          <span className={styles.badge}>{t("Belum tersimpan")}</span>
        </div>
        <div className={styles.divider} />
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            <Database size={17} strokeWidth={1.7} />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>{t("Dokumen & lampiran")}</span>
            <span className={styles.rowDesc}>
              {t("Belum ada unggahan karena pemrosesan dokumen belum tersedia.")}
            </span>
          </div>
          <span className={styles.badge}>{t("Belum tersedia")}</span>
        </div>
      </Section>

      <Section
        id="settings-data-catatan"
        title="Catatan privasi"
        description="Yang perlu kamu tahu tentang data di halaman ini."
      >
        <p className={styles.note}>
          {t(
            "Preferensi tidak pernah dikirim ke server. Menghapus data browser akan menghapus pengaturan ini juga. Karena backend belum tersambung, belum ada akun, tugas, atau catatan yang benar-benar tersimpan."
          )}
        </p>
      </Section>
    </>
  );
}
