"use client";

import { ArrowUp, Menu, Paperclip } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import BrandMark from "./brand-mark";
import SettingsPanel from "./settings-panel";
import { DETAIL_LINES } from "../lib/robot-copy";
import {
  getPreferences,
  useAppPreferences,
  type ChatTextSize,
  type ChatWidth,
} from "../lib/preferences";
import { clearChatDraft, readChatDraft, writeChatDraft } from "../lib/chat-draft";

type Message = { id: number; text: string; at: number };

const workspaceStyles = {
  workspace: "flex h-dvh min-w-0 flex-1 flex-col bg-[var(--app-bg)]",
  header:
    "flex h-[52px] flex-none items-center gap-[10px] border-b border-[var(--app-line)] px-4",
  menuBtn:
    "hidden size-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-[var(--app-text-soft)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] max-[900px]:grid",
  headerTitle: "text-[13.5px] font-medium text-[var(--app-text)]",
  headerSpacer: "flex-1",
  chat: "flex min-h-0 flex-1 flex-col",
  scroll:
    "flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-6 max-[900px]:px-[14px] max-[900px]:py-5",
  empty: "m-auto w-full max-w-[var(--chat-max-width)]",
  emptyMark:
    "mb-5 grid size-10 place-items-center rounded-[11px] bg-[var(--app-contrast)] text-[var(--app-contrast-text)] [&_svg]:size-[22px]",
  emptyTitle:
    "mb-2 text-[26px] leading-[1.2] font-semibold tracking-[-0.02em] text-[var(--app-text-strong)] max-[640px]:text-[22px]",
  emptyText:
    "mb-6 max-w-[52ch] text-[14px] leading-[1.6] text-[var(--app-muted)]",
  suggestions:
    "grid grid-cols-1 gap-2 min-[641px]:grid-cols-2",
  suggestion:
    "cursor-pointer rounded-xl border border-[var(--app-line)] bg-transparent px-[13px] py-3 text-left text-[13px] leading-[1.4] text-[var(--app-text-soft)] transition-colors hover:border-[var(--app-line-strong)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] motion-reduce:transition-none",
  thread:
    "mx-auto flex w-full max-w-[var(--chat-max-width)] flex-col gap-[14px]",
  row: "flex justify-end",
  bubble:
    "max-w-[80%] wrap-anywhere rounded-2xl bg-[var(--app-active)] px-[14px] py-2.5 text-[length:var(--chat-font-size)] leading-[1.6] text-[var(--app-text)] whitespace-pre-wrap max-[640px]:max-w-[88%]",
  bubbleTime:
    "mt-[3px] block text-right text-[10.5px] leading-[1.4] text-[var(--app-muted)]",
  systemNote: "m-0 text-[12.5px] leading-[1.6] text-[var(--app-muted)]",
  composerWrap:
    "flex-none px-5 pt-[10px] pb-[max(18px,env(safe-area-inset-bottom))] max-[900px]:px-3 max-[900px]:pb-[14px]",
  composer:
    "mx-auto flex w-full max-w-[var(--chat-max-width)] flex-col gap-1.5 rounded-[18px] border border-[var(--app-line-strong)] bg-[var(--app-surface)] px-[10px] pt-[10px] pb-2 transition-colors focus-within:border-[var(--app-ring)] motion-reduce:transition-none",
  textarea:
    "max-h-40 min-h-6 w-full resize-none border-0 bg-transparent px-1 py-0.5 text-[length:var(--chat-font-size)] leading-[1.55] text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)]",
  actions: "flex items-center gap-1.5",
  iconBtn:
    "grid size-8 cursor-pointer place-items-center rounded-[9px] border-0 bg-transparent p-0 text-[var(--app-muted)] hover:enabled:bg-[var(--app-hover)] hover:enabled:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-50 aria-[disabled=true]:cursor-pointer aria-[disabled=true]:text-[var(--app-muted)]",
  send:
    "ml-auto grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-[var(--app-active)] p-0 text-[var(--app-muted)] transition-colors disabled:cursor-not-allowed motion-reduce:transition-none",
  sendActive:
    "cursor-pointer bg-[var(--app-contrast)] text-[var(--app-contrast-text)] hover:opacity-[0.86]",
  notice:
    "mx-auto mt-2 w-full max-w-[var(--chat-max-width)] text-center text-xs leading-[1.5] text-[var(--app-muted)]",
  composerHint:
    "mx-auto mt-[7px] w-full max-w-[var(--chat-max-width)] text-center text-[11.5px] leading-[1.5] text-[var(--app-muted)]",
  placeholder: "m-auto max-w-[560px] px-5 py-6 text-left",
  placeholderStatus:
    "mb-3 inline-flex items-center rounded-full border border-[var(--app-line)] bg-[var(--app-hover)] px-[9px] py-[3px] text-[11px] tracking-[0.04em] text-[var(--app-muted)] uppercase",
  placeholderFoot:
    "mt-4 border-t border-[var(--app-line)] pt-[14px] text-[12.5px] leading-[1.65] text-[var(--app-muted)]",
};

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

const CHAT_FONT_SIZES: Record<ChatTextSize, string> = {
  small: "13px",
  medium: "14.5px",
  large: "16.5px",
};

const CHAT_WIDTHS: Record<ChatWidth, string> = {
  comfortable: "680px",
  wide: "860px",
};

const timeFormat = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
});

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
  const preferences = useAppPreferences();
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!getPreferences().persistDraft) return;
    const saved = readChatDraft();
    // localStorage hanya bisa dibaca setelah mount, jadi pemulihan draf
    // memang terjadi di effect dan bukan saat render server.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setDraft(saved);
  }, []);

  useEffect(() => {
    if (preferences.persistDraft) {
      writeChatDraft(draft);
    } else {
      clearChatDraft();
    }
  }, [draft, preferences.persistDraft]);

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

  useEffect(() => {
    if (active !== "chat" || !preferences.autoFocusComposer) return;
    textareaRef.current?.focus();
  }, [active, preferences.autoFocusComposer]);

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    setMessages((prev) => [
      ...prev,
      { id: Date.now(), text, at: Date.now() },
    ]);
    setDraft("");
    setNotice("Pesan belum dikirim. Chat belum terhubung ke backend agent.");
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter") return;
    const withModifier = event.ctrlKey || event.metaKey;
    if (preferences.enterToSend) {
      if (event.shiftKey) return;
      event.preventDefault();
      submit();
      return;
    }
    if (withModifier) {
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
    <main
      className={workspaceStyles.workspace}
      style={
        {
          "--chat-font-size": CHAT_FONT_SIZES[preferences.chatTextSize],
          "--chat-max-width": CHAT_WIDTHS[preferences.chatWidth],
        } as CSSProperties
      }
    >
      <header className={workspaceStyles.header}>
        <button
          className={workspaceStyles.menuBtn}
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
        <span className={workspaceStyles.headerTitle}>{title}</span>
        <span className={workspaceStyles.headerSpacer} />
      </header>

      {active === "chat" ? (
        <div className={workspaceStyles.chat}>
          <div className={workspaceStyles.scroll} ref={scrollRef}>
            {messages.length === 0 ? (
              <div className={workspaceStyles.empty}>
                <div className={workspaceStyles.emptyMark}>
                  <BrandMark className="size-[22px]" />
                </div>
                <h1 className={workspaceStyles.emptyTitle}>
                  Halo, apa yang bisa saya bantu?
                </h1>
                <p className={workspaceStyles.emptyText}>
                  Tanyakan materi, minta ringkasan dokumen, atau susun rencana
                  tugas. Agent hanya menjalankan tindakan setelah kamu setujui.
                </p>
                {preferences.showSuggestions ? (
                  <div className={workspaceStyles.suggestions}>
                    {SUGGESTIONS.map((text) => (
                      <button
                        key={text}
                        className={workspaceStyles.suggestion}
                        onClick={() => pickSuggestion(text)}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className={workspaceStyles.thread}>
                {messages.map((message) => (
                  <div key={message.id} className={workspaceStyles.row}>
                    <div className={workspaceStyles.bubble}>
                      {message.text}
                      {preferences.showTimestamps ? (
                        <time
                          className={workspaceStyles.bubbleTime}
                          dateTime={new Date(message.at).toISOString()}
                        >
                          {timeFormat.format(message.at)}
                        </time>
                      ) : null}
                    </div>
                  </div>
                ))}
                <p className={workspaceStyles.systemNote}>
                  Belum ada respons AI. Backend agent belum tersambung.
                </p>
              </div>
            )}
          </div>

          <div className={workspaceStyles.composerWrap}>
            <form className={workspaceStyles.composer} onSubmit={onSubmit}>
              <textarea
                ref={textareaRef}
                className={workspaceStyles.textarea}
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
              <div className={workspaceStyles.actions}>
                <button
                  type="button"
                  className={workspaceStyles.iconBtn}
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
                  className={`${workspaceStyles.send} ${draft.trim() ? workspaceStyles.sendActive : ""}`}
                  aria-label="Kirim pesan"
                  disabled={!draft.trim()}
                >
                  <ArrowUp size={17} strokeWidth={2} />
                </button>
              </div>
            </form>
            {!preferences.enterToSend ? (
              <p className={workspaceStyles.composerHint}>
                Enter menambah baris. Ctrl + Enter mengirim pesan.
              </p>
            ) : null}
            {notice ? (
              <p className={workspaceStyles.notice} role="status">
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
        <div className={workspaceStyles.scroll}>
          <div className={workspaceStyles.placeholder}>
            <span className={workspaceStyles.placeholderStatus}>
              Belum terhubung
            </span>
            <h2 className="mb-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[var(--app-text-strong)]">
              {title}
            </h2>
            <p className="m-0 text-[13.5px] leading-[1.65] text-[var(--app-muted)]">
              {DETAIL_LINES[active] ?? "Halaman ini belum dibuat."}
            </p>
            <p className={workspaceStyles.placeholderFoot}>
              Brexa juga menjelaskan bagian ini lewat gelembung di layarnya.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
