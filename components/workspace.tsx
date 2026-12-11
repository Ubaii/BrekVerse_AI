"use client";

import { ArrowUp, Menu, Paperclip } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import BrandMark from "./brand-mark";
import SettingsPanel from "./settings-panel";
import { DETAIL_LINES } from "../lib/robot-copy";
import styles from "./workspace.module.css";

type Message = { id: number; text: string };

const SECTION_TITLES: Record<string, string> = {
  chat: "Chat",
  dashboard: "Dashboard",
  tasks: "Tugas",
  calendar: "Kalender",
  notes: "Catatan",
  integrations: "Integrasi",
  settings: "Pengaturan",
};

const SUGGESTIONS = [
  "Susun rencana belajar minggu ini",
  "Ringkas isi PDF tugas",
  "Buat jadwal dari daftar deadline",
  "Pecah tugas besar jadi langkah kecil",
];

type WorkspaceProps = {
  active: string;
  onOpenNav: () => void;
  onHint: (id: string, rect: DOMRect) => void;
  onComposerFocus: (rect: DOMRect) => void;
  onComposerBlur: () => void;
  onIntentEnd: () => void;
  onResetPreferences: () => void;
};

export default function Workspace({
  active,
  onOpenNav,
  onHint,
  onComposerFocus,
  onComposerBlur,
  onIntentEnd,
  onResetPreferences,
}: WorkspaceProps) {
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [draft]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    setMessages((prev) => [...prev, { id: Date.now(), text }]);
    setDraft("");
    setNotice("Pesan belum dikirim. Chat belum terhubung ke backend agent.");
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  const pickSuggestion = (text: string) => {
    setDraft(text);
    textareaRef.current?.focus();
  };

  const title = SECTION_TITLES[active] ?? "BrekVerse AI";

  return (
    <main className={styles.workspace}>
      <header className={styles.header}>
        <button
          className={styles.menuBtn}
          onClick={onOpenNav}
          aria-label="Buka navigasi"
          onMouseEnter={(event) =>
            onHint("menu", event.currentTarget.getBoundingClientRect())
          }
          onMouseLeave={onIntentEnd}
          onFocus={(event) =>
            onHint("menu", event.currentTarget.getBoundingClientRect())
          }
          onBlur={onIntentEnd}
        >
          <Menu size={18} strokeWidth={1.7} />
        </button>
        <span className={styles.headerTitle}>{title}</span>
        <span className={styles.headerSpacer} />
      </header>

      {active === "chat" ? (
        <div className={styles.chat}>
          <div className={styles.scroll} ref={scrollRef}>
            {messages.length === 0 ? (
              <div className={styles.empty}>
                <div className={styles.emptyMark}>
                  <BrandMark />
                </div>
                <h1 className={styles.emptyTitle}>Halo, apa yang bisa saya bantu?</h1>
                <p className={styles.emptyText}>
                  Tanyakan materi, minta ringkasan dokumen, atau susun rencana
                  tugas. Agent hanya menjalankan tindakan setelah kamu setujui.
                </p>
                <div className={styles.suggestions}>
                  {SUGGESTIONS.map((text) => (
                    <button
                      key={text}
                      className={styles.suggestion}
                      onClick={() => pickSuggestion(text)}
                    >
                      {text}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className={styles.thread}>
                {messages.map((message) => (
                  <div key={message.id} className={styles.row}>
                    <div className={styles.bubble}>{message.text}</div>
                  </div>
                ))}
                <p className={styles.systemNote}>
                  Belum ada respons AI. Backend agent belum tersambung.
                </p>
              </div>
            )}
          </div>

          <div className={styles.composerWrap}>
            <form className={styles.composer} onSubmit={onSubmit}>
              <textarea
                ref={textareaRef}
                className={styles.textarea}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={onKeyDown}
                onFocus={(event) =>
                  onComposerFocus(event.currentTarget.getBoundingClientRect())
                }
                onBlur={onComposerBlur}
                placeholder="Tanya apa saja, atau tempel tugasmu di sini"
                rows={1}
                aria-label="Pesan untuk BrekVerse AI"
              />
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  aria-label="Lampirkan dokumen"
                  title="Unggah dokumen belum tersedia"
                  aria-disabled="true"
                  onMouseEnter={(event) =>
                    onHint("attach", event.currentTarget.getBoundingClientRect())
                  }
                  onMouseLeave={onIntentEnd}
                  onFocus={(event) =>
                    onHint("attach", event.currentTarget.getBoundingClientRect())
                  }
                  onBlur={onIntentEnd}
                  onClick={(event) =>
                    onHint("attach", event.currentTarget.getBoundingClientRect())
                  }
                >
                  <Paperclip size={17} strokeWidth={1.7} />
                </button>
                <button
                  type="submit"
                  className={`${styles.send} ${draft.trim() ? styles.sendActive : ""}`}
                  aria-label="Kirim pesan"
                  disabled={!draft.trim()}
                >
                  <ArrowUp size={17} strokeWidth={2} />
                </button>
              </div>
            </form>
            {notice ? (
              <p className={styles.notice} role="status">
                {notice}
              </p>
            ) : null}
          </div>
        </div>
      ) : active === "settings" ? (
        <SettingsPanel
          onResetPreferences={onResetPreferences}
        />
      ) : (
        <div className={styles.scroll}>
          <div className={styles.placeholder}>
            <span className={styles.placeholderStatus}>Belum terhubung</span>
            <h2>{title}</h2>
            <p>{DETAIL_LINES[active] ?? "Halaman ini belum dibuat."}</p>
            <p className={styles.placeholderFoot}>
              Brexa juga menjelaskan bagian ini lewat gelembung di layarnya.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
