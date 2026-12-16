"use client";

import Image from "next/image";
import Link from "next/link";
import { AudioLines, FileText, X } from "lucide-react";
import { FiAlignLeft } from "react-icons/fi";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Dashboard from "./dashboard/dashboard";
import Tasks from "./tasks/tasks";
import Notes from "./notes/notes";
import Calendar from "./calendar/calendar";
import Integrations from "./integrations/integrations";
import SettingsPanel from "./settings-panel";
import VoiceChatDialog from "./chat/voice-chat-dialog";
import { AiActions } from "./ui/ai-actions";
import { VercelV0Chat } from "./ui/v0-ai-chat";
import { DETAIL_LINES } from "../lib/robot-copy";
import {
  getPreferences,
  useAppPreferences,
  type ChatTextSize,
  type ChatWidth,
} from "../lib/preferences";
import { clearChatDraft, readChatDraft, writeChatDraft } from "../lib/chat-draft";
import { useTranslate } from "../lib/i18n";

type LocalAttachment = {
  id: string;
  file: File;
  url: string;
  isImage: boolean;
  canPreview: boolean;
};

type Message = {
  id: number;
  from: "user" | "assistant";
  text: string;
  at: number;
  attachments: LocalAttachment[];
  audioUrl?: string;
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

const subscribeNoop = () => () => {};
const getLocalHour = (): number | null => new Date().getHours();
const getServerHour = () => null;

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
  empty:
    "m-auto flex w-full max-w-[var(--chat-max-width)] flex-col items-center px-4 text-center",
  emptyTitle:
    "mb-3 text-[30px] leading-[1.2] font-semibold tracking-[-0.03em] text-[var(--app-text-strong)] max-[640px]:text-[25px]",
  emptyText:
    "m-0 max-w-[52ch] text-[13.5px] leading-[1.65] text-[var(--app-muted)]",
  thread:
    "mx-auto flex w-full max-w-[var(--chat-max-width)] flex-col gap-6 pb-5",
  row: "flex justify-end",
  bubble:
    "max-w-[80%] wrap-anywhere rounded-[24px] bg-[var(--app-hover)] px-5 py-3 text-[length:var(--chat-font-size)] leading-[1.6] text-[var(--app-text)] whitespace-pre-wrap max-[640px]:max-w-[88%]",
  assistantBubble:
    "max-w-full wrap-anywhere py-1 text-[length:var(--chat-font-size)] leading-[1.7] text-[var(--app-text)] whitespace-pre-wrap",
  bubbleTime:
    "mt-[3px] block text-right text-[10.5px] leading-[1.4] text-[var(--app-muted)]",
  systemNote: "m-0 text-[12.5px] leading-[1.6] text-[var(--app-muted)]",
  composerWrap:
    "flex-none px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] max-[900px]:px-3 max-[900px]:pb-[max(14px,env(safe-area-inset-bottom))]",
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

const CHAT_FONT_SIZES: Record<ChatTextSize, string> = {
  small: "13px",
  medium: "14.5px",
  large: "16.5px",
};

const CHAT_WIDTHS: Record<ChatWidth, string> = {
  comfortable: "680px",
  wide: "860px",
};

type WorkspaceProps = {
  active: string;
  greetingName?: string;
  onPromptLimitReached: () => void;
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
  greetingName,
  onPromptLimitReached,
  onNavigate,
  onOpenNav,
  onHint,
  onComposerFocus,
  onComposerBlur,
  onIntentEnd,
  onResetPreferences,
}: WorkspaceProps) {
  const preferences = useAppPreferences();
  const t = useTranslate();
  const [draft, setDraft] = useState("");
  const [voiceChatOpen, setVoiceChatOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [remainingFreePrompts, setRemainingFreePrompts] = useState<number | null>(5);
  const [attachments, setAttachments] = useState<LocalAttachment[]>([]);
  const [attachmentNotice, setAttachmentNotice] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordingStarting, setRecordingStarting] = useState(false);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlsRef = useRef(new Set<string>());
  const attachmentIdRef = useRef(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingRequestRef = useRef(false);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const localHour = useSyncExternalStore(
    subscribeNoop,
    getLocalHour,
    getServerHour,
  );
  const timeFormat = new Intl.DateTimeFormat(
    preferences.language === "en" ? "en-US" : "id-ID",
    { hour: "2-digit", minute: "2-digit" }
  );

  useEffect(
    () => () => {
      const recorder = mediaRecorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        recorder.onerror = null;
        if (recorder.state !== "inactive") recorder.stop();
      }
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current.clear();
    },
    []
  );

  useEffect(() => {
    if (active !== "chat" && mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  }, [active]);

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

  const submit = async () => {
    if (isSending) return;
    if (remainingFreePrompts === 0) {
      onPromptLimitReached();
      return;
    }

    const text = draft.trim();
    if (!text) {
      if (attachments.length > 0) {
        setNotice("Lampiran tetap lokal. Tulis pesan teks untuk mengirim ke OpenRouter.");
        setNoticeIsError(false);
      }
      return;
    }

    const sentAt = Date.now();
    const submittedAttachments = attachments;
    const userMessage: Message = {
      id: sentAt,
      from: "user",
      text,
      at: sentAt,
      attachments: submittedAttachments,
    };
    const requestMessages = [
      ...messages
        .filter((message) => message.text.trim())
        .map((message) => ({
          role: message.from,
          content: message.text,
        })),
      { role: "user", content: text },
    ].slice(-20);

    setMessages((prev) => [
      ...prev,
      userMessage,
    ]);
    setDraft("");
    setAttachments([]);
    setAttachmentNotice(null);
    setNotice(null);
    setNoticeIsError(false);
    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: requestMessages }),
      });
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (response.status === 401) {
        setMessages((prev) => prev.filter((message) => message.id !== sentAt));
        setDraft(text);
        setAttachments(submittedAttachments);
        setNotice("Batas 5 prompt gratis sudah habis. Masuk untuk melanjutkan.");
        setNoticeIsError(true);
        onPromptLimitReached();
        return;
      }

      if (!response.ok) {
        const errorMessage =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "OpenRouter gagal memproses pesan. Coba lagi.";
        throw new Error(errorMessage);
      }

      const reply =
        typeof payload === "object" &&
        payload !== null &&
        "reply" in payload &&
        typeof payload.reply === "string"
          ? payload.reply.trim()
          : "";
      if (!reply) throw new Error("OpenRouter tidak mengirim jawaban teks.");

      const remaining =
        typeof payload === "object" &&
        payload !== null &&
        "remainingFreePrompts" in payload &&
        (typeof payload.remainingFreePrompts === "number" ||
          payload.remainingFreePrompts === null)
          ? payload.remainingFreePrompts
          : null;
      setRemainingFreePrompts(remaining);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          from: "assistant",
          text: reply,
          at: Date.now(),
          attachments: [],
        },
      ]);
      if (remaining === 0) {
        setNotice("Batas 5 prompt gratis sudah habis. Masuk untuk melanjutkan.");
        setNoticeIsError(false);
      } else if (submittedAttachments.length > 0) {
        setNotice("Lampiran tetap lokal; hanya teks yang dikirim ke OpenRouter.");
        setNoticeIsError(false);
      }
    } catch (error) {
      setNotice(
        error instanceof TypeError
          ? "Tidak dapat menghubungi server chat. Periksa koneksi lalu coba lagi."
          : error instanceof Error
            ? error.message
            : "OpenRouter gagal memproses pesan. Coba lagi.",
      );
      setNoticeIsError(true);
    } finally {
      setIsSending(false);
    }
  };

  const startVoiceRecording = async () => {
    if (recordingRequestRef.current) return;
    setRecordingError(null);

    if (
      typeof MediaRecorder === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setRecordingError(t("Perekaman suara tidak didukung di browser ini."));
      return;
    }

    recordingRequestRef.current = true;
    setRecordingStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (activeRef.current !== "chat") {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      audioStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        setRecordingError(t("Rekaman gagal. Periksa mikrofon dan coba lagi."));
        setRecording(false);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
        mediaRecorderRef.current = null;
        setRecording(false);

        const chunks = audioChunksRef.current;
        audioChunksRef.current = [];
        if (chunks.length === 0) {
          setRecordingError(t("Rekaman kosong. Coba rekam lagi."));
          return;
        }

        const audio = new Blob(chunks, {
          type: recorder.mimeType || chunks[0].type || "audio/webm",
        });
        const url = URL.createObjectURL(audio);
        objectUrlsRef.current.add(url);
        setMessages((current) => [
          ...current,
          {
            id: Date.now(),
            from: "user",
            text: "",
            at: Date.now(),
            attachments: [],
            audioUrl: url,
          },
        ]);
        setNotice(
          "Voice note hanya tersedia di sesi ini. Rekaman tidak dikirim ke OpenRouter.",
        );
        setNoticeIsError(false);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch (error) {
      const denied =
        error instanceof DOMException && error.name === "NotAllowedError";
      setRecordingError(
        t(
          denied
            ? "Izin mikrofon ditolak. Izinkan akses mikrofon untuk merekam."
            : "Mikrofon tidak dapat diakses. Periksa izin browser dan coba lagi.",
        ),
      );
      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
      mediaRecorderRef.current = null;
    } finally {
      recordingRequestRef.current = false;
      setRecordingStarting(false);
    }
  };

  const toggleVoiceRecording = () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      return;
    }
    void startVoiceRecording();
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter") return;
    const withModifier = event.ctrlKey || event.metaKey;
    if (preferences.enterToSend) {
      if (event.shiftKey) return;
      event.preventDefault();
      void submit();
      return;
    }
    if (withModifier) {
      event.preventDefault();
      void submit();
    }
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
        rejected.push(
          `${file.name}: ${t("maksimal")} ${MAX_ATTACHMENTS} ${t("lampiran.")}`,
        );
      } else if (!supported) {
        rejected.push(`${file.name}: ${t("jenis file belum didukung.")}`);
      } else if (file.size > MAX_ATTACHMENT_BYTES) {
        rejected.push(`${file.name}: ${t("ukuran file maksimal 10 MB.")}`);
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
          : t("Pilih file yang didukung.")
    );
  };

  const removeAttachment = (attachment: LocalAttachment) => {
    URL.revokeObjectURL(attachment.url);
    objectUrlsRef.current.delete(attachment.url);
    setAttachments((current) =>
      current.filter((item) => item.id !== attachment.id)
    );
  };

  const title = t(SECTION_TITLES[active] ?? "BrekVerse AI");
  const greeting =
    localHour === null
      ? t("Halo, mau mulai dari mana?")
      : (() => {
          const greetingKey =
            preferences.language === "en"
              ? localHour < 12
                ? "Good morning"
                : localHour < 17
                  ? "Good afternoon"
                  : "Good evening"
              : localHour < 11
                ? "Selamat pagi"
                : localHour < 15
                  ? "Selamat siang"
                  : localHour < 19
                    ? "Selamat sore"
                    : "Selamat malam";
          return `${t(greetingKey)}${greetingName ? `, ${greetingName}` : ""}.`;
        })();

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
          aria-label={t("Buka navigasi")}
          onMouseEnter={(event) =>
            onHint("menu", event.currentTarget.getBoundingClientRect())
          }
          onMouseLeave={onIntentEnd}
          onFocus={(event) =>
            onHint("menu", event.currentTarget.getBoundingClientRect())
          }
          onBlur={onIntentEnd}
        >
          <FiAlignLeft size={18} aria-hidden="true" />
        </button>
        <span className={workspaceStyles.headerTitle}>{title}</span>
        <span className={workspaceStyles.headerSpacer} />
      </header>

      {active === "chat" ? (
        <button
          type="button"
          className="fixed top-16 right-3 z-[35] hidden size-11 cursor-pointer place-items-center rounded-full bg-[#1d4ed8] text-white shadow-[0_8px_24px_rgba(29,78,216,0.2)] transition-[transform,background-color] hover:bg-[#1e40af] active:scale-95 active:bg-[#1e40af] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] max-[1100px]:grid"
          aria-label={t("Mulai obrolan suara")}
          title={t("Mulai obrolan suara")}
          onClick={() => setVoiceChatOpen(true)}
        >
          <AudioLines size={16} aria-hidden="true" />
        </button>
      ) : null}

      {active === "chat" ? (
        <div className={workspaceStyles.chat}>
          <div className={workspaceStyles.scroll} ref={scrollRef}>
            {messages.length === 0 ? (
              <div className={workspaceStyles.empty}>
                <h1 className={workspaceStyles.emptyTitle}>{greeting}</h1>
                <p className={workspaceStyles.emptyText}>
                  {t(
                    "Chat teks dikirim ke OpenRouter. Kamu bisa mencoba 5 prompt tanpa login; setelah itu masuk untuk melanjutkan. Lampiran dan voice note tetap lokal."
                  )}
                </p>
              </div>
            ) : (
              <div className={workspaceStyles.thread}>
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`${workspaceStyles.row} ${message.from === "assistant" ? "justify-start" : ""}`}
                  >
                    <div
                      className={
                        message.from === "assistant"
                          ? workspaceStyles.assistantBubble
                          : workspaceStyles.bubble
                      }
                    >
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
                                aria-label={`${t("Buka foto")} ${attachment.file.name}`}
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
                                title={`${t("Unduh")} ${attachment.file.name}`}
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
                      {message.audioUrl ? (
                        <audio
                          controls
                          preload="metadata"
                          src={message.audioUrl}
                          aria-label={t("Putar voice note")}
                          className="block max-w-[min(280px,70vw)]"
                        />
                      ) : null}
                      {message.text}
                      {message.from === "assistant" ? (
                        <AiActions content={message.text} />
                      ) : null}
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
                {isSending ? (
                  <p className={workspaceStyles.systemNote} role="status">
                    {t("Brexa sedang mengetik...")}
                  </p>
                ) : null}
              </div>
            )}
          </div>

          <div className={workspaceStyles.composerWrap}>
            {attachments.length ? (
              <div
                className={`${workspaceStyles.pendingAttachments} mx-auto mb-2 w-full max-w-[var(--chat-max-width)]`}
                aria-label={t("Lampiran yang akan ditambahkan")}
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
                      aria-label={`${t("Hapus lampiran")} ${attachment.file.name}`}
                      onClick={() => removeAttachment(attachment)}
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            <input
              ref={fileInputRef}
              type="file"
              className="sr-only"
              accept=".csv,.doc,.docx,.md,.pdf,.ppt,.pptx,.txt,.xls,.xlsx,.avif,.gif,.heic,.heif,.jpeg,.jpg,.png,.webp"
              multiple
              tabIndex={-1}
              aria-label={t("Pilih dokumen")}
              onChange={(event) => {
                addFiles(event.currentTarget.files);
                event.currentTarget.value = "";
              }}
            />
            <VercelV0Chat
              value={draft}
              textareaRef={textareaRef}
              canAttach={attachments.length < MAX_ATTACHMENTS}
              isSending={isSending}
              enterToSend={preferences.enterToSend}
              isRecording={recording}
              recordingStarting={recordingStarting}
              onValueChange={setDraft}
              onSubmit={onSubmit}
              onKeyDown={onKeyDown}
              onAttach={() => fileInputRef.current?.click()}
              onVoiceNote={toggleVoiceRecording}
              onOpenVoiceChat={() => setVoiceChatOpen(true)}
              onComposerFocus={onComposerFocus}
              onComposerBlur={onComposerBlur}
              onHint={onHint}
              onHintEnd={onIntentEnd}
            />
            {!preferences.enterToSend ? (
              <p className={workspaceStyles.composerHint}>
                {t("Enter menambah baris. Ctrl + Enter mengirim pesan.")}
              </p>
            ) : null}
            {attachments.length ? (
              <p className={workspaceStyles.fileNote}>
                {attachments.length}/{MAX_ATTACHMENTS} {t("lampiran")} ·{" "}
                {t("Maks. 10 MB per file")} · {t("hanya pratinjau lokal")}
              </p>
            ) : null}
            {attachmentNotice ? (
              <p className={workspaceStyles.notice} role="alert">
                {attachmentNotice}
              </p>
            ) : null}
            {notice ? (
              <p
                className={workspaceStyles.notice}
                role={noticeIsError ? "alert" : "status"}
              >
                {t(notice)}
                {remainingFreePrompts === 0 ? (
                  <>
                    {" "}
                    <Link
                      href="/auth/sign-in"
                      className="text-[var(--app-text)] underline underline-offset-2"
                    >
                      {t("Masuk untuk melanjutkan")}
                    </Link>
                  </>
                ) : null}
              </p>
            ) : null}
            {recording ? (
              <p className={workspaceStyles.notice} role="status">
                {t("Merekam voice note. Tekan tombol stop untuk menyimpan di sesi ini.")}
              </p>
            ) : null}
            {recordingError ? (
              <p className={workspaceStyles.notice} role="alert">
                {recordingError}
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
      ) : active === "notes" ? (
        <Notes />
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
              {t("Belum terhubung")}
            </span>
            <h2 className="mb-2.5 text-[22px] font-semibold tracking-[-0.015em] text-[var(--app-text-strong)]">
              {title}
            </h2>
            <p className="m-0 text-[13.5px] leading-[1.65] text-[var(--app-muted)]">
              {t(DETAIL_LINES[active] ?? "Halaman ini belum dibuat.")}
            </p>
            <p className={workspaceStyles.placeholderFoot}>
              {t(
                "Brexa juga menjelaskan bagian ini lewat gelembung di layarnya.",
              )}
            </p>
          </div>
        </div>
      )}
      {active === "chat" ? (
        <VoiceChatDialog
          open={voiceChatOpen}
          onOpenChange={setVoiceChatOpen}
        />
      ) : null}
    </main>
  );
}
