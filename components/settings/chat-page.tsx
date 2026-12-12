"use client";

import { useState } from "react";
import { Eraser, Keyboard, RotateCcw } from "lucide-react";
import {
  DEFAULT_PREFERENCES,
  updatePreferences,
  type AppPreferences,
} from "../../lib/preferences";
import { clearChatDraft } from "../../lib/chat-draft";
import {
  PageHeader,
  Row,
  Section,
  Segmented,
  ToggleRow,
  formatBytes,
  type Option,
} from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";

const CHAT_WIDTHS: Option<AppPreferences["chatWidth"]>[] = [
  { value: "comfortable", label: "Nyaman" },
  { value: "wide", label: "Lebar" },
];

const SHORTCUTS = [
  { keys: ["Enter"], action: "Kirim pesan saat opsi Enter aktif." },
  { keys: ["Shift", "Enter"], action: "Tambah baris baru tanpa mengirim." },
  { keys: ["Ctrl", "Enter"], action: "Kirim pesan walau Enter dinonaktifkan." },
  { keys: ["Esc"], action: "Tutup navigasi di layar kecil." },
];

export default function ChatPage({
  preferences,
  draftBytes,
}: {
  preferences: AppPreferences;
  draftBytes: number;
}) {
  const [cleared, setCleared] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  const clearDraft = () => {
    clearChatDraft();
    setCleared(true);
  };

  const resetChatPreferences = () => {
    updatePreferences({
      chatTextSize: DEFAULT_PREFERENCES.chatTextSize,
      chatWidth: DEFAULT_PREFERENCES.chatWidth,
      enterToSend: DEFAULT_PREFERENCES.enterToSend,
      showSuggestions: DEFAULT_PREFERENCES.showSuggestions,
      persistDraft: DEFAULT_PREFERENCES.persistDraft,
      showTimestamps: DEFAULT_PREFERENCES.showTimestamps,
      autoFocusComposer: DEFAULT_PREFERENCES.autoFocusComposer,
    });
    setResetNotice(true);
  };

  return (
    <>
      <PageHeader
        title="Chat"
        description="Atur cara mengetik, mengirim, dan menampilkan pesan. Semua pilihan berlaku langsung di ruang chat."
      />

      <Section
        id="settings-chat-input"
        title="Mengirim pesan"
        description="Tentukan bagaimana tombol Enter bekerja."
      >
        <ToggleRow
          title="Enter untuk mengirim"
          description={
            preferences.enterToSend
              ? "Enter mengirim pesan. Shift + Enter menambah baris baru."
              : "Enter menambah baris baru. Ctrl + Enter mengirim pesan."
          }
          checked={preferences.enterToSend}
          onCheckedChange={(enterToSend) =>
            updatePreferences({ enterToSend })
          }
        />
        <div className={styles.divider} />
        <ToggleRow
          title="Fokus otomatis ke kotak chat"
          description="Kursor langsung siap mengetik setiap kali kamu membuka Chat."
          checked={preferences.autoFocusComposer}
          onCheckedChange={(autoFocusComposer) =>
            updatePreferences({ autoFocusComposer })
          }
        />
      </Section>

      <Section
        id="settings-chat-bantuan"
        title="Bantuan & draf"
        description="Kendali atas saran dan teks yang belum terkirim."
      >
        <ToggleRow
          title="Tampilkan saran prompt"
          description="Menampilkan empat contoh pertanyaan saat chat masih kosong."
          checked={preferences.showSuggestions}
          onCheckedChange={(showSuggestions) =>
            updatePreferences({ showSuggestions })
          }
        />
        <div className={styles.divider} />
        <ToggleRow
          title="Simpan draf otomatis"
          description="Draf yang belum dikirim tetap ada setelah halaman dimuat ulang. Hanya tersimpan di perangkat ini."
          checked={preferences.persistDraft}
          onCheckedChange={(persistDraft) =>
            updatePreferences({ persistDraft })
          }
        />
        <div className={styles.divider} />
        <div className={styles.actionRow}>
          <span className={styles.actionText}>
            Draf tersimpan: <b>{formatBytes(draftBytes)}</b>
          </span>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={clearDraft}
            disabled={draftBytes === 0}
          >
            <Eraser size={14} strokeWidth={1.9} />
            Hapus draf
          </button>
        </div>
        {cleared ? (
          <p className={styles.inlineNote} role="status">
            Draf chat dihapus dari perangkat ini.
          </p>
        ) : null}
      </Section>

      <Section
        id="settings-chat-tampilan"
        title="Tampilan percakapan"
        description="Lebar kolom dan informasi waktu pada pesan."
      >
        <Row
          title="Lebar percakapan"
          description="Nyaman menjaga baris tetap pendek. Lebar memakai ruang layar lebih banyak."
          stack
        >
          <Segmented
            name="chat-width"
            label="Lebar percakapan"
            value={preferences.chatWidth}
            options={CHAT_WIDTHS}
            onChange={(chatWidth) => updatePreferences({ chatWidth })}
          />
        </Row>
        <div className={styles.divider} />
        <ToggleRow
          title="Tampilkan waktu pesan"
          description="Menambahkan jam pengiriman di bawah setiap pesan yang kamu kirim."
          checked={preferences.showTimestamps}
          onCheckedChange={(showTimestamps) =>
            updatePreferences({ showTimestamps })
          }
        />
      </Section>

      <Section
        id="settings-chat-pintasan"
        title="Pintasan keyboard"
        description="Daftar tombol yang bisa dipakai di kotak chat."
      >
        <p className={styles.shortcuts}>
          <Keyboard size={15} strokeWidth={1.8} aria-hidden="true" />
          <span>Pintasan berlaku selama kursor berada di kotak pesan.</span>
        </p>
        <div className={styles.divider} />
        <ul className={styles.shortcutList}>
          {SHORTCUTS.map((shortcut) => (
            <li key={shortcut.action} className={styles.shortcutRow}>
              <span className={styles.keyGroup}>
                {shortcut.keys.map((key) => (
                  <kbd key={key} className={styles.kbd}>
                    {key}
                  </kbd>
                ))}
              </span>
              <span className={styles.shortcutAction}>{shortcut.action}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="settings-chat-reset"
        title="Kembalikan pengaturan chat"
        description="Hanya pilihan chat yang dikembalikan; tema dan pengaturan lain tidak berubah."
      >
        <div className={styles.actionRow}>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={resetChatPreferences}
          >
            <RotateCcw size={14} strokeWidth={1.9} aria-hidden="true" />
            Kembalikan ke bawaan
          </button>
        </div>
        {resetNotice ? (
          <p className={styles.notice} role="status">
            Pengaturan chat dikembalikan ke bawaan.
          </p>
        ) : null}
      </Section>
    </>
  );
}
