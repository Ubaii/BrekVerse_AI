"use client";

import Image from "next/image";
import {
  ArrowUp,
  ArrowUpRight,
  CalendarDays,
  BookOpen,
  Camera,
  FileText,
  ListChecks,
  Menu,
  Paperclip,
  X,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import BrandMark from "./brand-mark";
import Dashboard from "./dashboard/dashboard";
import Tasks from "./tasks/tasks";
import Calendar from "./calendar/calendar";
import Integrations from "./integrations/integrations";
import SettingsPanel from "./settings-panel";
import { DETAIL_LINES } from "../lib/robot-copy";
import {
  getPreferences,
  useAppPreferences,
  type ChatTextSize,
  type ChatWidth,
} from "../lib/preferences";
import { clearChatDraft, readChatDraft, writeChatDraft } from "../lib/chat-draft";

type LocalAttachment = {
  id: string;
  file: File;
  url: string;
  isImage: boolean;
  canPreview: boolean;
};

type Message = {
  id: number;
  text: string;
  at: number;
  attachments: LocalAttachment[];
};

const MAX_ATTACHMENTS = 5;
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const IMAGE_EXTENSIONS = new Set([
  "avif",
  "gif",
  "heic",
  "heif",
  "jpeg",
  "jpg",
  "png",
  "webp",
]);
const PREVIEWABLE_IMAGE_EXTENSIONS = new Set([
  "avif",
  "gif",
  "jpeg",
  "jpg",
  "png",
  "webp",
]);
const DOCUMENT_EXTENSIONS = new Set([
  "csv",
  "doc",
  "docx",
  "md",
  "pdf",
  "ppt",
  "pptx",
  "txt",
  "xls",
  "xlsx",
]);

function getExtension(fileName: string) {
  return fileName.split(".").pop()?.toLowerCase() ?? "";
}

function formatFileSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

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
  emptyIntro:
    "mb-7 max-w-[540px] rounded-2xl border border-[var(--app-line)] bg-[var(--app-surface)] p-5 max-[640px]:mb-6 max-[640px]:p-4",
  emptyMark:
    "mb-5 grid size-10 place-items-center rounded-[11px] bg-[var(--app-contrast)] text-[var(--app-contrast-text)] [&_svg]:size-[22px]",
  emptyEyebrow:
    "mb-2 block text-[11px] font-medium tracking-[0.08em] text-[var(--app-muted)] uppercase",
  emptyTitle:
    "mb-2 text-[25px] leading-[1.2] font-semibold tracking-[-0.02em] text-[var(--app-text-strong)] max-[640px]:text-[22px]",
  emptyText:
    "m-0 max-w-[52ch] text-[13.5px] leading-[1.65] text-[var(--app-muted)]",
  suggestionHeading:
    "mb-2.5 block text-[11px] font-medium tracking-[0.06em] text-[var(--app-muted)] uppercase",
  suggestions:
    "grid grid-cols-1 gap-2.5 min-[641px]:grid-cols-2",
  suggestion:
    "flex min-h-[58px] cursor-pointer items-center gap-3 rounded-xl border border-[var(--app-line)] bg-transparent px-3 py-2.5 text-left text-[13px] leading-[1.4] text-[var(--app-text-soft)] transition-colors hover:border-[var(--app-line-strong)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] motion-reduce:transition-none",
  suggestionIcon:
    "grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--app-hover)] text-[var(--app-muted)]",
  suggestionText: "min-w-0 flex-1",
  thread:
    "mx-auto flex w-full max-w-[var(--chat-max-width)] flex-col gap-[14px]",
  row: "flex justify-end",
  bubble:
    "max-w-[80%] wrap-anywhere rounded-2xl bg-[var(--app-active)] px-[14px] py-2.5 text-[length:var(--chat-font-size)] leading-[1.6] text-[var(--app-text)] whitespace-pre-wrap max-[640px]:max-w-[88%]",
  bubbleTime:
    "mt-[3px] block text-right text-[10.5px] leading-[1.4] text-[var(--app-muted)]",
  systemNote: "m-0 text-[12.5px] leading-[1.6] text-[var(--app-muted)]",
  composerWrap:
    "flex-none px-5 pt-[10px] pb-[max(18px,env(safe-area-inset-bottom))] max-[900px]:px-3 max-[900px]:pb-[max(14px,env(safe-area-inset-bottom))]",
  composer:
    "mx-auto flex w-full max-w-[var(--chat-max-width)] flex-col gap-1.5 rounded-[18px] border border-[var(--app-line-strong)] bg-[var(--app-surface)] px-[10px] pt-[10px] pb-2 transition-colors focus-within:border-[var(--app-ring)] motion-reduce:transition-none",
  textarea:
    "max-h-40 min-h-6 w-full resize-none border-0 bg-transparent px-1 py-0.5 text-[length:var(--chat-font-size)] leading-[1.55] text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)] max-[640px]:min-h-10",
  actions: "flex flex-wrap items-center gap-1.5",
  iconBtn:
    "grid size-9 cursor-pointer place-items-center rounded-[9px] border-0 bg-transparent p-0 text-[var(--app-muted)] hover:enabled:bg-[var(--app-hover)] hover:enabled:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-50 max-[640px]:size-11",
  send:
    "ml-auto grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-[var(--app-active)] p-0 text-[var(--app-muted)] transition-colors disabled:cursor-not-allowed motion-reduce:transition-none max-[640px]:size-11",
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
  pendingAttachments:
    "flex max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]",
  pendingAttachment:
    "flex w-[min(220px,70vw)] min-w-0 shrink-0 items-center gap-2 rounded-xl border border-[var(--app-line)] bg-[var(--app-hover)] p-2",
  attachmentThumbnail:
    "size-11 shrink-0 rounded-lg object-cover",
  attachmentFileIcon:
    "grid size-11 shrink-0 place-items-center rounded-lg bg-[var(--app-active)] text-[var(--app-text-soft)]",
  attachmentText: "min-w-0 flex-1",
  attachmentName: "block truncate text-[12px] font-medium text-[var(--app-text)]",
  attachmentSize: "mt-0.5 block text-[11px] text-[var(--app-muted)]",
  removeAttachment:
    "grid size-8 shrink-0 place-items-center rounded-lg border-0 bg-transparent text-[var(--app-muted)] hover:bg-[var(--app-active)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]",
  messageAttachments:
    "mb-2 grid max-w-full grid-cols-1 gap-1.5 min-[420px]:grid-cols-2",
  messageImageLink:
    "block min-w-0 overflow-hidden rounded-xl border border-[var(--app-line)]",
  messageImage: "max-h-56 w-full object-cover",
  messageFile:
    "flex min-w-0 items-center gap-2 rounded-xl border border-[var(--app-line)] bg-[var(--app-surface)] p-2 text-[var(--app-text)]",
  fileNote: "m-0 px-1 text-[11px] leading-[1.45] text-[var(--app-muted)]",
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
  { text: "Rencanakan belajar minggu ini", icon: CalendarDays },
  { text: "Ringkas bahan tugas", icon: FileText },
  { text: "Susun jadwal dari deadline", icon: BookOpen },
  { text: "Pecah tugas jadi langkah kecil", icon: ListChecks },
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
  onNavigate: (id: string) => void;
  onOpenNav: () => void;
  onHint: (id: string, rect: DOMRect) => void;
  onComposerFocus: (rect: DOMRect) => void;
  onComposerBlur: () => void;
  onIntentEnd: () => void;
  onResetPreferences: () => void;
};

export default function Workspace({
  active,
  onNavigate,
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
  const [attachments, setAttachments] = useState<LocalAttachment[]>([]);
  const [attachmentNotice, setAttachmentNotice] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const objectUrlsRef = useRef(new Set<string>());
  const attachmentIdRef = useRef(0);

  useEffect(
    () => () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current.clear();
    },
    []
  );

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
    if (!text && attachments.length === 0) return;
    setMessages((prev) => [
      ...prev,
      { id: Date.now(), text, at: Date.now(), attachments },
    ]);
    setDraft("");
    setAttachments([]);
    setAttachmentNotice(null);
    setNotice(
      "Pesan dan lampiran hanya tampil di sesi ini. Backend AI belum terhubung, jadi belum ada yang dikirim."
    );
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

  const addFiles = (selectedFiles: FileList | null) => {
    if (!selectedFiles?.length) return;

    const accepted: LocalAttachment[] = [];
    const rejected: string[] = [];
    let remaining = MAX_ATTACHMENTS - attachments.length;

    Array.from(selectedFiles).forEach((file) => {
      const extension = getExtension(file.name);
      const isImage = IMAGE_EXTENSIONS.has(extension);
      const canPreview = PREVIEWABLE_IMAGE_EXTENSIONS.has(extension);
      const supported =
        isImage || DOCUMENT_EXTENSIONS.has(extension);

      if (remaining <= 0) {
        rejected.push(`${file.name}: maksimal ${MAX_ATTACHMENTS} lampiran.`);
      } else if (!supported) {
        rejected.push(`${file.name}: jenis file belum didukung.`);
      } else if (file.size > MAX_ATTACHMENT_BYTES) {
        rejected.push(`${file.name}: ukuran file maksimal 10 MB.`);
      } else {
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.add(url);
        accepted.push({
          id: `${Date.now()}-${attachmentIdRef.current++}`,
          file,
          url,
          isImage,
          canPreview,
        });
        remaining -= 1;
      }
    });

    if (accepted.length) {
      setAttachments((current) => [...current, ...accepted]);
    }
    setAttachmentNotice(
      rejected.length
        ? rejected.join(" ")
        : accepted.length
          ? null
          : "Pilih file yang didukung."
    );
  };

  const removeAttachment = (attachment: LocalAttachment) => {
    URL.revokeObjectURL(attachment.url);
    objectUrlsRef.current.delete(attachment.url);
    setAttachments((current) =>
      current.filter((item) => item.id !== attachment.id)
    );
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
                <div className={workspaceStyles.emptyIntro}>
                  <div className={workspaceStyles.emptyMark}>
                    <BrandMark className="size-[22px]" />
                  </div>
                  <span className={workspaceStyles.emptyEyebrow}>
                    BrekVerse AI
                  </span>
                  <h1 className={workspaceStyles.emptyTitle}>
                    Halo, mau mulai dari mana?
                  </h1>
                  <p className={workspaceStyles.emptyText}>
                    Tulis pesan atau pilih contoh untuk mengisi kotak chat.
                    Balasan AI belum tersedia karena backend belum terhubung.
                  </p>
                </div>
                {preferences.showSuggestions ? (
                  <>
                    <span className={workspaceStyles.suggestionHeading}>
                      Contoh untuk memulai
                    </span>
                    <div className={workspaceStyles.suggestions}>
                    {SUGGESTIONS.map(({ text, icon: Icon }) => (
                      <button
                        key={text}
                        className={workspaceStyles.suggestion}
                        onClick={() => pickSuggestion(text)}
                      >
                        <span className={workspaceStyles.suggestionIcon}>
                          <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
                        </span>
                        <span className={workspaceStyles.suggestionText}>
                          {text}
                        </span>
                        <ArrowUpRight
                          size={15}
                          className="shrink-0 text-[var(--app-muted)]"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                    </div>
                  </>
                ) : null}
                <p className="mt-4 text-[11.5px] leading-relaxed text-[var(--app-muted)]">
                  File dan foto bisa dilampirkan untuk pratinjau lokal, belum
                  untuk dianalisis AI.
                </p>
              </div>
            ) : (
              <div className={workspaceStyles.thread}>
                {messages.map((message) => (
                  <div key={message.id} className={workspaceStyles.row}>
                    <div className={workspaceStyles.bubble}>
                      {message.attachments.length ? (
                        <div className={workspaceStyles.messageAttachments}>
                          {message.attachments.map((attachment) =>
                            attachment.canPreview ? (
                              <a
                                key={attachment.id}
                                href={attachment.url}
                                target="_blank"
                                rel="noreferrer"
                                className={workspaceStyles.messageImageLink}
                                aria-label={`Buka foto ${attachment.file.name}`}
                              >
                                <Image
                                  src={attachment.url}
                                  alt={attachment.file.name}
                                  width={220}
                                  height={220}
                                  unoptimized
                                  className={workspaceStyles.messageImage}
                                />
                              </a>
                            ) : (
                              <a
                                key={attachment.id}
                                href={attachment.url}
                                download={attachment.file.name}
                                className={workspaceStyles.messageFile}
                                title={`Unduh ${attachment.file.name}`}
                              >
                                <FileText
                                  size={17}
                                  className="shrink-0 text-[var(--app-muted)]"
                                  aria-hidden="true"
                                />
                                <span className="min-w-0">
                                  <span className={workspaceStyles.attachmentName}>
                                    {attachment.file.name}
                                  </span>
                                  <span className={workspaceStyles.attachmentSize}>
                                    {formatFileSize(attachment.file.size)}
                                  </span>
                                </span>
                              </a>
                            )
                          )}
                        </div>
                      ) : null}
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
              {attachments.length ? (
                <div
                  className={workspaceStyles.pendingAttachments}
                  aria-label="Lampiran yang akan ditambahkan"
                >
                  {attachments.map((attachment) => (
                    <div
                      key={attachment.id}
                      className={workspaceStyles.pendingAttachment}
                    >
                      {attachment.canPreview ? (
                        <Image
                          src={attachment.url}
                          alt={`Pratinjau ${attachment.file.name}`}
                          width={44}
                          height={44}
                          unoptimized
                          className={workspaceStyles.attachmentThumbnail}
                        />
                      ) : (
                        <span className={workspaceStyles.attachmentFileIcon}>
                          <FileText size={18} aria-hidden="true" />
                        </span>
                      )}
                      <span className={workspaceStyles.attachmentText}>
                        <span className={workspaceStyles.attachmentName}>
                          {attachment.file.name}
                        </span>
                        <span className={workspaceStyles.attachmentSize}>
                          {formatFileSize(attachment.file.size)}
                        </span>
                      </span>
                      <button
                        type="button"
                        className={workspaceStyles.removeAttachment}
                        aria-label={`Hapus lampiran ${attachment.file.name}`}
                        onClick={() => removeAttachment(attachment)}
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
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
                placeholder="Tulis pesan atau lampirkan file dan foto"
                rows={1}
                aria-label="Pesan untuk BrekVerse AI"
              />
              <div className={workspaceStyles.actions}>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="sr-only"
                  accept=".csv,.doc,.docx,.md,.pdf,.ppt,.pptx,.txt,.xls,.xlsx,.avif,.gif,.heic,.heif,.jpeg,.jpg,.png,.webp"
                  multiple
                  tabIndex={-1}
                  aria-label="Pilih dokumen"
                  onChange={(event) => {
                    addFiles(event.currentTarget.files);
                    event.currentTarget.value = "";
                  }}
                />
                <input
                  ref={photoInputRef}
                  type="file"
                  className="sr-only"
                  accept="image/*"
                  capture="environment"
                  multiple
                  tabIndex={-1}
                  aria-label="Pilih atau ambil foto"
                  onChange={(event) => {
                    addFiles(event.currentTarget.files);
                    event.currentTarget.value = "";
                  }}
                />
                <button
                  type="button"
                  className={workspaceStyles.iconBtn}
                  aria-label="Lampirkan file"
                  title="Lampirkan file"
                  disabled={attachments.length >= MAX_ATTACHMENTS}
                  onClick={() => fileInputRef.current?.click()}
                  onMouseEnter={(event) =>
                    onHint("attach", event.currentTarget.getBoundingClientRect())
                  }
                  onMouseLeave={onIntentEnd}
                  onFocus={(event) =>
                    onHint("attach", event.currentTarget.getBoundingClientRect())
                  }
                  onBlur={onIntentEnd}
                >
                  <Paperclip size={17} strokeWidth={1.7} />
                </button>
                <button
                  type="button"
                  className={workspaceStyles.iconBtn}
                  aria-label="Tambah foto atau buka kamera"
                  title="Tambah foto atau buka kamera"
                  disabled={attachments.length >= MAX_ATTACHMENTS}
                  onClick={() => photoInputRef.current?.click()}
                  onMouseEnter={(event) =>
                    onHint("attach", event.currentTarget.getBoundingClientRect())
                  }
                  onMouseLeave={onIntentEnd}
                  onFocus={(event) =>
                    onHint("attach", event.currentTarget.getBoundingClientRect())
                  }
                  onBlur={onIntentEnd}
                >
                  <Camera size={17} strokeWidth={1.7} />
                </button>
                <button
                  type="submit"
                  className={`${workspaceStyles.send} ${draft.trim() ? workspaceStyles.sendActive : ""}`}
                  aria-label="Kirim pesan"
                  disabled={!draft.trim() && attachments.length === 0}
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
            {attachments.length ? (
              <p className={workspaceStyles.fileNote}>
                {attachments.length}/{MAX_ATTACHMENTS} lampiran · Maks. 10 MB
                per file · hanya pratinjau lokal
              </p>
            ) : null}
            {attachmentNotice ? (
              <p className={workspaceStyles.notice} role="alert">
                {attachmentNotice}
              </p>
            ) : null}
            {notice ? (
              <p className={workspaceStyles.notice} role="status">
                {notice}
              </p>
            ) : null}
          </div>
        </div>
      ) : active === "dashboard" ? (
        <Dashboard onNavigate={onNavigate} />
      ) : active === "tasks" ? (
        <Tasks onNavigate={onNavigate} />
      ) : active === "calendar" ? (
        <Calendar onNavigate={onNavigate} />
      ) : active === "integrations" ? (
        <Integrations />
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
