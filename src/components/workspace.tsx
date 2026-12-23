"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, FileText, Plus, ShieldCheck, X } from "lucide-react";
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
import FlowDesigner from "./flow/flow-designer";
import Calendar from "./calendar/calendar";
import Integrations from "./integrations/integrations";
import SettingsPanel from "./settings-panel";
import NotificationCenter from "./notification-center";
import { AiActions } from "./ui/ai-actions";
import { VercelV0Chat } from "./ui/v0-ai-chat";
import MorphOrb, { MorphThinkingLabel } from "./ui/ai-thinking-orb-and-input";
import BrexaLogo from "./brexa-logo";
import { DETAIL_LINES } from "../lib/robot-copy";
import {
  getPreferences,
  useAppPreferences,
  type ChatTextSize,
  type ChatWidth,
} from "../lib/preferences";
import { clearChatDraft, readChatDraft, writeChatDraft } from "../lib/chat-draft";
import { useTranslate } from "../lib/i18n";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  ApiError,
  createConversation,
  decideApproval,
  listApprovals,
  listConversationMessages,
  listConversations,
  sendConversationMessage,
  uploadDocument,
  type AgentStepTrace,
  type ApprovalItem,
  type ChatMessageItem,
  type ConversationItem,
} from "../lib/api/backend";

type LocalAttachment = {
  id: string;
  file: File;
  url: string;
  isImage: boolean;
  canPreview: boolean;
};

type Message = {
  id: number | string;
  from: "user" | "assistant";
  text: string;
  at: number;
  attachments: LocalAttachment[];
  audioUrl?: string;
  trace?: AgentStepTrace[];
  approvals?: ApprovalItem[];
  error?: string | null;
};

const BACKEND_DOC_EXTENSIONS = new Set(["csv", "md", "pdf", "txt"]);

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

function isAgentStepTrace(value: unknown): value is AgentStepTrace {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    !("stage" in value) ||
    !("status" in value) ||
    !("detail" in value)
  ) {
    return false;
  }
  return (
    ["understand", "analyze", "plan", "execute", "verify", "report"].includes(
      String(value.stage),
    ) &&
    ["completed", "awaiting_approval", "failed", "skipped"].includes(
      String(value.status),
    ) &&
    typeof value.detail === "string"
  );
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
    "flex h-14 flex-none items-center gap-3 border-b border-[var(--app-line)] px-4 max-[640px]:gap-2 max-[640px]:px-3",
  menuBtn:
    "hidden size-10 cursor-pointer place-items-center rounded-[10px] border-0 bg-transparent p-0 text-[var(--app-text-soft)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] max-[900px]:grid",
  headerTitle: "text-[13.5px] font-semibold text-[var(--app-text)]",
  headerStatus:
    "hidden items-center gap-2 whitespace-nowrap text-[12px] text-[var(--app-muted)] min-[760px]:inline-flex",
  headerDot: "size-1.5 shrink-0 rounded-full bg-[var(--app-line-strong)]",
  headerDotActive: "bg-[var(--app-accent)]",
  historySelect:
    "h-9 max-w-[200px] rounded-[10px] border border-[var(--app-line)] bg-transparent px-2.5 text-[12px] text-[var(--app-text-soft)] transition-colors hover:border-[var(--app-line-strong)] focus-visible:border-[var(--app-ring)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-60 max-[640px]:max-w-[132px]",
  headerSpacer: "flex-1",
  chat: "flex min-h-0 flex-1 flex-col",
  scroll:
    "flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-8 max-[900px]:px-4 max-[900px]:py-6",
  empty:
    "m-auto flex w-full max-w-[var(--chat-max-width)] flex-col items-start px-1 py-6 text-left",
  emptyAgent: "mb-7 flex items-center gap-3",
  agentMark:
    "grid size-10 shrink-0 place-items-center rounded-full border border-[var(--app-line-strong)] bg-[var(--app-surface)]",
  agentMeta: "flex min-w-0 flex-col gap-0.5",
  agentName: "m-0 text-[12.5px] font-semibold leading-[1.3] text-[var(--app-text)]",
  agentStatus:
    "m-0 flex items-center gap-1.5 text-[11.5px] leading-[1.4] text-[var(--app-muted)]",
  agentDot: "size-1.5 shrink-0 rounded-full bg-[var(--app-line-strong)]",
  emptyTitle:
    "m-0 font-serif text-[clamp(2rem,4.2vw,3.25rem)] leading-[1.08] font-normal tracking-[-0.025em] text-[var(--app-text-strong)]",
  emptyText:
    "mt-4 mb-0 max-w-[54ch] text-[14px] leading-[1.7] text-[var(--app-muted)]",
  quickStart: "mt-8 w-full max-w-[580px]",
  quickLabel: "mt-0 mb-2 text-[12px] font-medium text-[var(--app-muted)]",
  quickList: "m-0 list-none border-t border-[var(--app-line)] p-0",
  quickItem: "border-b border-[var(--app-line)]",
  quickButton:
    "group flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent px-0.5 py-3 text-left text-[13.5px] leading-[1.5] text-[var(--app-text-soft)] transition-colors hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]",
  quickIcon:
    "shrink-0 text-[var(--app-muted)] transition-colors group-hover:text-[var(--app-accent)]",
  thread:
    "relative mx-auto flex w-full max-w-[var(--chat-max-width)] flex-col gap-7 pb-6 before:absolute before:top-3 before:bottom-6 before:left-[15px] before:w-px before:bg-[var(--app-line)] max-[700px]:before:hidden",
  row: "flex justify-end pl-11 max-[700px]:pl-0",
  assistantRow:
    "relative grid grid-cols-[32px_minmax(0,1fr)] items-start gap-4 max-[700px]:grid-cols-1 max-[700px]:gap-2",
  assistantMark:
    "relative z-[1] grid size-8 place-items-center rounded-full border border-[var(--app-line-strong)] bg-[var(--app-bg)] max-[700px]:hidden",
  assistantMarkInline:
    "hidden items-center gap-2 text-[12px] font-semibold text-[var(--app-text-soft)] max-[700px]:flex",
  assistantMarkInlineIcon:
    "grid size-6 place-items-center rounded-full border border-[var(--app-line-strong)] bg-[var(--app-surface)]",
  assistantContent: "min-w-0",
  bubble:
    "max-w-[82%] wrap-anywhere rounded-[14px] border border-[var(--app-line)] bg-[var(--app-surface)] px-4 py-3 text-[length:var(--chat-font-size)] leading-[1.65] text-[var(--app-text)] whitespace-pre-wrap max-[700px]:max-w-[92%]",
  assistantBubble:
    "min-w-0 max-w-full wrap-anywhere py-0.5 font-serif text-[length:var(--chat-font-size)] leading-[1.75] text-[var(--app-text)] whitespace-pre-wrap",
  bubbleTime:
    "mt-1.5 block font-sans text-[11px] leading-[1.4] text-[var(--app-muted)]",
  systemNote:
    "m-0 flex min-h-8 items-center gap-2.5 py-0.5 font-serif text-[15px] leading-[1.6] text-[var(--app-muted)] max-[700px]:min-h-0",
  thinkingDot:
    "size-2 shrink-0 rounded-full bg-[var(--app-accent)] animate-pulse motion-reduce:animate-none",
  loadingPanel:
    "m-auto flex w-full max-w-[var(--chat-max-width)] items-center gap-3 px-1 py-6",
  loadingTitle: "m-0 text-[13.5px] font-medium text-[var(--app-text)]",
  loadingText: "m-0 mt-1 text-[12.5px] leading-[1.5] text-[var(--app-muted)]",
  trace:
    "mt-3 rounded-[12px] border border-[var(--app-line)] bg-[var(--app-surface)] px-3.5 py-2.5 font-sans text-[12px] leading-[1.55] text-[var(--app-muted)]",
  traceSummary:
    "cursor-pointer select-none rounded-[4px] font-medium text-[var(--app-text-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]",
  traceList: "m-0 mt-3 flex list-none flex-col gap-2 p-0",
  traceItem: "flex items-start gap-2.5",
  traceDot: "mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--app-accent)]",
  traceDotMuted: "bg-[var(--app-line-strong)]",
  traceDotFailed: "bg-[var(--destructive)]",
  traceStage: "font-medium capitalize text-[var(--app-text-soft)]",
  composerWrap:
    "flex-none border-t border-[var(--app-line)] bg-[var(--app-bg)] px-5 pt-3 pb-[max(18px,env(safe-area-inset-bottom))] max-[900px]:px-4 max-[900px]:pb-[max(14px,env(safe-area-inset-bottom))]",
  composerMeta:
    "mx-auto mt-2.5 flex w-full max-w-[var(--chat-max-width)] flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[11.5px] leading-[1.5] text-[var(--app-muted)]",
  quotaWrap: "flex min-w-0 flex-1 items-center gap-2.5",
  quotaMeter:
    "h-1 w-24 shrink-0 overflow-hidden rounded-full bg-[var(--app-line)]",
  quotaMeterFill:
    "block h-full rounded-full bg-[var(--app-accent)] transition-[width] duration-300 motion-reduce:transition-none",
  metaHint: "m-0 shrink-0",
  notice:
    "mx-auto mt-2 w-full max-w-[var(--chat-max-width)] rounded-[10px] border border-[var(--app-line)] bg-[var(--app-surface)] px-3 py-2 text-[12px] leading-[1.55] text-[var(--app-text-soft)]",
  noticeError: "text-[var(--app-text-strong)]",
  placeholder: "m-auto max-w-[560px] px-5 py-6 text-left",
  placeholderStatus:
    "mb-3 inline-flex items-center rounded-[10px] border border-[var(--app-line)] bg-[var(--app-surface)] px-2.5 py-1 text-[11.5px] text-[var(--app-muted)]",
  placeholderFoot:
    "mt-4 border-t border-[var(--app-line)] pt-[14px] text-[12.5px] leading-[1.65] text-[var(--app-muted)]",
  pendingAttachments:
    "mx-auto mb-2 flex w-full max-w-[var(--chat-max-width)] gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]",
  pendingAttachment:
    "flex w-[min(240px,76vw)] min-w-0 shrink-0 items-center gap-2 rounded-[12px] border border-[var(--app-line)] bg-[var(--app-surface)] p-2",
  attachmentThumbnail: "size-11 shrink-0 rounded-[8px] object-cover",
  attachmentFileIcon:
    "grid size-11 shrink-0 place-items-center rounded-[8px] bg-[var(--app-hover)] text-[var(--app-text-soft)]",
  attachmentText: "min-w-0 flex-1",
  attachmentName: "block truncate text-[12px] font-medium text-[var(--app-text)]",
  attachmentSize: "mt-0.5 block text-[11px] text-[var(--app-muted)]",
  removeAttachment:
    "grid size-10 shrink-0 cursor-pointer place-items-center rounded-[8px] border-0 bg-transparent text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]",
  messageAttachments:
    "mb-2 grid max-w-full grid-cols-1 gap-1.5 min-[420px]:grid-cols-2",
  messageImageLink:
    "block min-w-0 overflow-hidden rounded-[12px] border border-[var(--app-line)]",
  messageImage: "max-h-56 w-full object-cover",
  messageFile:
    "flex min-w-0 items-center gap-2 rounded-[12px] border border-[var(--app-line)] bg-[var(--app-surface)] p-2 text-[var(--app-text)]",
  fileNote:
    "mx-auto mt-2 mb-0 w-full max-w-[var(--chat-max-width)] text-[11.5px] leading-[1.5] text-[var(--app-muted)]",
};

const SECTION_TITLES: Record<string, string> = {
  chat: "Chat",
  dashboard: "Dashboard",
  tasks: "Tugas",
  calendar: "Kalender",
  notes: "Catatan",
  flow: "Flow Designer",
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

const QUICK_PROMPTS = [
  {
    label: "Susun rencana belajar",
    prompt:
      "Susun rencana belajar tiga hari untuk ujian minggu depan. Tanyakan dulu mata kuliah dan topiknya.",
  },
  {
    label: "Pecah tugas besar",
    prompt:
      "Bantu aku memecah tugas besar menjadi langkah kecil yang realistis. Tanyakan dulu detail tugasnya.",
  },
  {
    label: "Uji pemahamanku",
    prompt:
      "Uji pemahamanku dengan lima pertanyaan singkat tentang topik yang sedang kupelajari. Tanyakan dulu topiknya.",
  },
] as const;

type WorkspaceProps = {
  active: string;
  greetingName?: string;
  onPromptLimitReached: () => void;
  onSuggestSignIn: () => void;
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
  onSuggestSignIn,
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
  const { ready: authReady, user } = useAuth();
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [conversationsOwnerId, setConversationsOwnerId] = useState<string | null>(
    null,
  );
  const [conversationOwnerId, setConversationOwnerId] = useState<string | null>(
    null,
  );
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [sending, setSending] = useState(false);
  const [decidingApprovalId, setDecidingApprovalId] = useState<string | null>(
    null,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [remainingFreePrompts, setRemainingFreePrompts] = useState<number | null>(
    10,
  );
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
  const userId = user?.id;
  const visibleMessages =
    conversationOwnerId === (userId ?? null) ? messages : [];
  const visibleConversations =
    conversationsOwnerId === userId ? conversations : [];

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    if (!authReady || !userId) return;

    let cancelled = false;
    listConversations()
      .then((rows) => {
        if (!cancelled) {
          setConversations(rows);
          setConversationsOwnerId(userId);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setNotice(
          err instanceof ApiError
            ? err.message
            : "Gagal memuat daftar percakapan.",
        );
        setNoticeIsError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, userId]);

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
  }, [messages, sending]);

  useEffect(() => {
    if (active !== "chat" || !preferences.autoFocusComposer) return;
    textareaRef.current?.focus();
  }, [active, preferences.autoFocusComposer]);

  useEffect(() => {
    if (!authReady || user) return;
    let cancelled = false;
    fetch("/api/chat", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        if (cancelled || typeof data !== "object" || data === null) return;
        const remaining = (data as { remainingFreePrompts?: unknown })
          .remainingFreePrompts;
        if (typeof remaining === "number") {
          setRemainingFreePrompts(remaining);
        }
      })
      .catch(() => {
        // Sisa prompt hanya informasi tambahan; kegagalan tidak menghalangi chat tamu.
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const directProvider =
    preferences.chatProvider === "auto"
      ? undefined
      : preferences.chatProvider;

  const buildDirectMessages = (text: string) =>
    [
      ...visibleMessages
        .filter((message) => message.text.trim())
        .map((message) => ({
          role: message.from,
          content: message.text,
        })),
      { role: "user", content: text },
    ].slice(-20);

  const requestDirectChat = async (text: string): Promise<string> => {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: buildDirectMessages(text),
        ...(directProvider ? { provider: directProvider } : {}),
      }),
    });
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (!response.ok) {
      const errorMessage =
        typeof payload === "object" &&
        payload !== null &&
        "error" in payload &&
        typeof payload.error === "string"
          ? payload.error
          : "Gateway AI gagal memproses pesan. Coba lagi.";
      throw new Error(errorMessage);
    }
    const reply =
      typeof payload === "object" &&
      payload !== null &&
      "reply" in payload &&
      typeof payload.reply === "string"
        ? payload.reply.trim()
        : "";
    if (!reply) throw new Error("Gateway AI tidak mengirim jawaban teks.");
    return reply;
  };

  const submit = async () => {
    if (sending) return;
    const text = draft.trim();
    const submittedAttachments = attachments;

    // Guest trial flow (unauthenticated): keep origin/main's 5-prompt /api/chat route
    if (!user) {
      if (remainingFreePrompts === 0) {
        onPromptLimitReached();
        return;
      }
      if (!text) {
        if (submittedAttachments.length > 0) {
          setNotice(
            "Lampiran tetap lokal. Tulis pesan teks atau masuk untuk memakai AI agent dan unggah dokumen.",
          );
          setNoticeIsError(false);
        }
        return;
      }

      if (conversationOwnerId !== null) {
        setMessages([]);
        setConversationId(null);
      }
      setConversationOwnerId(null);

      const sentAt = Date.now();
      const userMessage: Message = {
        id: sentAt,
        from: "user",
        text,
        at: sentAt,
        attachments: submittedAttachments,
      };
      const requestMessages = buildDirectMessages(text);

      setMessages((prev) => [...prev, userMessage]);
      setDraft("");
      setAttachments([]);
      setAttachmentNotice(null);
      setNotice(null);
      setNoticeIsError(false);
      setSending(true);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: requestMessages,
            ...(directProvider ? { provider: directProvider } : {}),
          }),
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
          setNotice(
            "Batas 10 prompt gratis sudah habis. Masuk untuk melanjutkan.",
          );
          setNoticeIsError(true);
          setRemainingFreePrompts(0);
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
              : "Gateway AI gagal memproses pesan. Coba lagi.";
          throw new Error(errorMessage);
        }

        const reply =
          typeof payload === "object" &&
          payload !== null &&
          "reply" in payload &&
          typeof payload.reply === "string"
            ? payload.reply.trim()
            : "";
        if (!reply) throw new Error("Gateway AI tidak mengirim jawaban teks.");

        const remaining =
          typeof payload === "object" &&
          payload !== null &&
          "remainingFreePrompts" in payload &&
          (typeof payload.remainingFreePrompts === "number" ||
            payload.remainingFreePrompts === null)
            ? payload.remainingFreePrompts
            : null;
        const shouldSuggestSignIn =
          typeof payload === "object" &&
          payload !== null &&
          "shouldSuggestSignIn" in payload &&
          payload.shouldSuggestSignIn === true;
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
          setNotice(
            "Batas 10 prompt gratis sudah habis. Masuk untuk melanjutkan.",
          );
          setNoticeIsError(false);
        } else if (shouldSuggestSignIn && typeof remaining === "number") {
          setNotice(
            `${t("Kamu sudah memakai")} ${10 - remaining} ${t(
              "dari 10 prompt gratis. Masuk agar riwayat chat tersimpan.",
            )}`,
          );
          setNoticeIsError(false);
          onSuggestSignIn();
        } else if (submittedAttachments.length > 0) {
          setNotice("Lampiran tetap lokal; hanya teks yang dikirim ke gateway AI.");
          setNoticeIsError(false);
        }
      } catch (error) {
        setNotice(
          error instanceof TypeError
            ? "Tidak dapat menghubungi server chat. Periksa koneksi lalu coba lagi."
            : error instanceof Error
              ? error.message
              : "Gateway AI gagal memproses pesan. Coba lagi.",
        );
        setNoticeIsError(true);
      } finally {
        setSending(false);
      }
      return;
    }

    // Authenticated flow: full FastAPI + LangGraph agent with documents & HITL approvals
    if (!text && submittedAttachments.length === 0) return;

    if (conversationOwnerId !== user.id) {
      setMessages([]);
      setConversationId(null);
    }
    setConversationOwnerId(user.id);

    setMessages((prev) => [
      ...prev,
      {
        id: `user-${Date.now()}`,
        from: "user",
        text,
        at: Date.now(),
        attachments: submittedAttachments,
      },
    ]);
    setDraft("");
    setAttachments([]);
    setAttachmentNotice(null);
    setNotice(null);
    setNoticeIsError(false);
    setSending(true);
    try {
      let activeConvId =
        conversationOwnerId === user.id ? conversationId : null;
      if (!activeConvId) {
        const conv = await createConversation(
          text ? text.slice(0, 60) : "Chat baru",
        );
        activeConvId = conv.id;
        setConversationId(conv.id);
        setConversations((prev) => [
          conv,
          ...prev.filter((item) => item.id !== conv.id),
        ]);
        setConversationsOwnerId(user.id);
      }

      const documentIds: string[] = [];
      let unsupportedCount = 0;
      for (const item of submittedAttachments) {
        const ext = getExtension(item.file.name);
        if (BACKEND_DOC_EXTENSIONS.has(ext)) {
          const uploaded = await uploadDocument(item.file, activeConvId);
          documentIds.push(uploaded.id);
        } else {
          unsupportedCount += 1;
        }
      }

      if (unsupportedCount > 0) {
        setNotice(
          "Lampiran gambar dipratinjau secara lokal; backend saat ini mengekstrak file PDF, TXT, MD, dan CSV.",
        );
        setNoticeIsError(false);
      }

      const promptText = text || "Ringkas dokumen terlampir.";
      const turn = await sendConversationMessage(
        activeConvId,
        promptText,
        documentIds,
        preferences.chatProvider === "auto"
          ? undefined
          : preferences.chatProvider,
      );

      setMessages((prev) => [
        ...prev,
        {
          id: turn.assistant_message.id,
          from: "assistant",
          text: turn.assistant_message.content,
          at: new Date(turn.assistant_message.created_at).getTime(),
          attachments: [],
          trace: turn.trace,
          approvals: turn.pending_approvals,
          error: turn.error,
        },
      ]);
    } catch (err: unknown) {
      const backendUnavailable =
        err instanceof ApiError && (err.status === 0 || err.status === 503);
      if (backendUnavailable && text) {
        try {
          const reply = await requestDirectChat(text);
          setMessages((prev) => [
            ...prev,
            {
              id: `fallback-${Date.now()}`,
              from: "assistant",
              text: reply,
              at: Date.now(),
              attachments: [],
              error: null,
            },
          ]);
          setNotice(
            "Agent backend sedang tidak tersedia; jawaban diberikan lewat mode chat langsung. Riwayat agent dan dokumen belum tersimpan.",
          );
          setNoticeIsError(false);
          return;
        } catch (fallbackError: unknown) {
          const fallbackMessage =
            fallbackError instanceof Error
              ? fallbackError.message
              : "Gateway AI gagal memproses pesan. Coba lagi.";
          setMessages((prev) => [
            ...prev,
            {
              id: `err-${Date.now()}`,
              from: "assistant",
              text: fallbackMessage,
              at: Date.now(),
              attachments: [],
              error: fallbackMessage,
            },
          ]);
          return;
        }
      }
      const message =
        err instanceof ApiError
          ? err.message
          : "Tidak dapat memproses permintaan ke backend.";
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          from: "assistant",
          text: message,
          at: Date.now(),
          attachments: [],
          error: message,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const loadConversation = async (nextConversationId: string) => {
    if (!nextConversationId || loadingConversation || sending) return;
    setLoadingConversation(true);
    setNotice(null);
    try {
      const [history, approvals] = await Promise.all([
        listConversationMessages(nextConversationId),
        listApprovals(undefined, nextConversationId),
      ]);
      const restoredMessages: Message[] = history
        .filter(
          (
            item,
          ): item is ChatMessageItem & {
            role: "user" | "assistant";
          } => item.role === "user" || item.role === "assistant",
        )
        .map((item) => {
          const approvalIds = Array.isArray(item.metadata.pending_approval_ids)
            ? new Set(
                item.metadata.pending_approval_ids.filter(
                  (id): id is string => typeof id === "string",
                ),
              )
            : new Set<string>();
          const trace = Array.isArray(item.metadata.trace)
            ? item.metadata.trace.filter(isAgentStepTrace)
            : undefined;
          const relatedApprovals = approvals.filter((approval) =>
            approvalIds.has(approval.id),
          );
          return {
            id: item.id,
            from: item.role,
            text: item.content,
            at: new Date(item.created_at).getTime(),
            attachments: [],
            trace,
            approvals: relatedApprovals,
            error:
              typeof item.metadata.error === "string"
                ? item.metadata.error
                : null,
          };
        });
      setConversationId(nextConversationId);
      setConversationOwnerId(userId ?? null);
      setMessages(restoredMessages);
    } catch (err: unknown) {
      setNotice(
        err instanceof ApiError
          ? err.message
          : "Gagal memuat riwayat percakapan.",
      );
      setNoticeIsError(true);
    } finally {
      setLoadingConversation(false);
    }
  };

  const handleApprovalDecision = async (
    approvalId: string,
    decision: "approve" | "reject",
  ) => {
    if (decidingApprovalId) return;
    setDecidingApprovalId(approvalId);
    try {
      const updated = await decideApproval(approvalId, decision);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.approvals
            ? {
                ...msg,
                approvals: msg.approvals.map((item) =>
                  item.id === approvalId ? updated : item,
                ),
              }
            : msg,
        ),
      );
    } catch (err: unknown) {
      setNotice(
        err instanceof ApiError
          ? err.message
          : "Gagal memproses keputusan persetujuan.",
      );
      setNoticeIsError(true);
    } finally {
      setDecidingApprovalId(null);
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

  const pendingApprovalCount = visibleMessages.reduce(
    (count, message) =>
      count +
      (message.approvals?.filter((approval) => approval.status === "pending")
        .length ?? 0),
    0,
  );
  const agentBusy =
    sending || loadingConversation || recording || recordingStarting;
  const agentWaiting = pendingApprovalCount > 0;
  const agentStatus = recordingStarting
    ? t("Menyiapkan mikrofon")
    : recording
      ? t("Merekam voice note")
      : loadingConversation
        ? t("Memuat riwayat")
        : sending
          ? t(user ? "Menyusun jawaban" : "Menunggu jawaban")
          : agentWaiting
            ? t("Menunggu persetujuanmu")
            : t("Siap membantu");

  const applyQuickPrompt = (prompt: string) => {
    setDraft(prompt);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(prompt.length, prompt.length);
    });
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
        {active === "chat" ? (
          <span
            className={workspaceStyles.headerStatus}
            role="status"
            aria-live="polite"
          >
            <span
              className={`${workspaceStyles.headerDot} ${
                agentBusy || agentWaiting
                  ? workspaceStyles.headerDotActive
                  : ""
              }`}
              aria-hidden="true"
            />
            {agentStatus}
          </span>
        ) : null}
        {active === "chat" && user ? (
          <select
            aria-label={t("Riwayat percakapan")}
            value={conversationId ?? ""}
            disabled={loadingConversation || sending}
            onChange={(event) => {
              const nextId = event.currentTarget.value;
              if (!nextId) {
                setConversationId(null);
                setConversationOwnerId(userId ?? null);
                setMessages([]);
                setNotice(null);
              } else {
                void loadConversation(nextId);
              }
            }}
            className={workspaceStyles.historySelect}
          >
            <option value="">{t("Chat baru")}</option>
            {visibleConversations.map((conversation) => (
              <option key={conversation.id} value={conversation.id}>
                {conversation.title}
              </option>
            ))}
          </select>
        ) : null}
        <span className={workspaceStyles.headerSpacer} />
        {user ? (
          <NotificationCenter userId={user.id} onNavigate={onNavigate} />
        ) : null}
      </header>

      {active === "chat" ? (
        <div className={workspaceStyles.chat}>
          <div className={workspaceStyles.scroll} ref={scrollRef}>
            {visibleMessages.length === 0 ? (
              loadingConversation ? (
                <div
                  className={workspaceStyles.loadingPanel}
                  role="status"
                  aria-live="polite"
                >
                  <span className={workspaceStyles.agentMark} aria-hidden="true">
                    <BrexaLogo size={24} />
                  </span>
                  <div className="min-w-0">
                    <p className={workspaceStyles.loadingTitle}>
                      {t("Memuat percakapan")}
                    </p>
                    <p className={workspaceStyles.loadingText}>
                      {t("Mengambil pesan dan persetujuan terakhir.")}
                    </p>
                  </div>
                </div>
              ) : (
                <div className={workspaceStyles.empty}>
                  <div className={workspaceStyles.emptyAgent}>
                    <span
                      className={workspaceStyles.agentMark}
                      aria-hidden="true"
                    >
                      <BrexaLogo size={24} />
                    </span>
                    <div className={workspaceStyles.agentMeta}>
                      <p className={workspaceStyles.agentName}>Brexa</p>
                      <p className={workspaceStyles.agentStatus}>
                        <span
                          className={`${workspaceStyles.agentDot} ${
                            agentWaiting ? "bg-[var(--app-accent)]" : ""
                          }`}
                          aria-hidden="true"
                        />
                        {agentStatus}
                      </p>
                    </div>
                  </div>
                  <h1 className={workspaceStyles.emptyTitle}>{greeting}</h1>
                  <p className={workspaceStyles.emptyText}>
                    {user
                      ? t(
                          "Tanya materi, unggah PDF atau catatan, lalu minta Brexa menyusun rencana belajar.",
                        )
                      : t(
                          "Coba 10 prompt gratis lewat gateway. Masuk untuk menyimpan riwayat dan mengunggah dokumen. Lampiran dan voice note tetap lokal selama mode tamu.",
                        )}
                  </p>
                  <div className={workspaceStyles.quickStart}>
                    <p className={workspaceStyles.quickLabel}>
                      {t("Mulai cepat")}
                    </p>
                    <ul className={workspaceStyles.quickList}>
                      {QUICK_PROMPTS.map((item) => (
                        <li key={item.label} className={workspaceStyles.quickItem}>
                          <button
                            type="button"
                            className={workspaceStyles.quickButton}
                            onClick={() => applyQuickPrompt(t(item.prompt))}
                          >
                            <span>{t(item.label)}</span>
                            <Plus
                              size={15}
                              aria-hidden="true"
                              className={workspaceStyles.quickIcon}
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )
            ) : (
              <div className={workspaceStyles.thread}>
                {visibleMessages.map((message) => {
                  const content = (
                    <>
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
                          className="mb-2 block max-w-[min(280px,70vw)]"
                        />
                      ) : null}
                      {message.text}
                      {message.approvals && message.approvals.length > 0 ? (
                        <div className="mt-3 space-y-2 font-sans">
                          {message.approvals.map((approval) => (
                            <div
                              key={approval.id}
                              className="rounded-[12px] border border-[var(--app-line-strong)] bg-[var(--app-bg)] p-3.5 text-[12.5px]"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--app-text)]">
                                  <ShieldCheck
                                    size={15}
                                    className="text-[var(--app-text-soft)]"
                                    aria-hidden="true"
                                  />
                                  {t("Persetujuan tindakan")}
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--app-muted)]">
                                  <span
                                    className={`size-1.5 rounded-full ${
                                      approval.status === "pending"
                                        ? "bg-[var(--app-accent)]"
                                        : "bg-[var(--app-line-strong)]"
                                    }`}
                                    aria-hidden="true"
                                  />
                                  {approval.status === "pending"
                                    ? t("Menunggu")
                                    : approval.status === "executed"
                                      ? t("Dieksekusi")
                                      : approval.status === "rejected"
                                        ? t("Ditolak")
                                        : approval.status}
                                </span>
                              </div>
                              <p className="mb-0 mt-2 text-[12.5px] leading-[1.55] text-[var(--app-text-soft)]">
                                {approval.summary}
                              </p>
                              {approval.status === "pending" ? (
                                <div className="mt-3 flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    disabled={decidingApprovalId === approval.id}
                                    onClick={() =>
                                      void handleApprovalDecision(
                                        approval.id,
                                        "approve",
                                      )
                                    }
                                    className="inline-flex h-10 min-w-[78px] cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border-0 bg-[var(--app-accent)] px-3.5 text-[12px] font-semibold text-[var(--app-accent-text)] transition-colors hover:enabled:bg-[var(--app-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-60 max-[640px]:h-11"
                                  >
                                    <Check size={14} aria-hidden="true" />
                                    {t("Setujui")}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={decidingApprovalId === approval.id}
                                    onClick={() =>
                                      void handleApprovalDecision(
                                        approval.id,
                                        "reject",
                                      )
                                    }
                                    className="inline-flex h-10 min-w-[78px] cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border border-[var(--app-line-strong)] bg-transparent px-3.5 text-[12px] font-medium text-[var(--app-text-soft)] transition-colors hover:enabled:bg-[var(--app-hover)] hover:enabled:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-60 max-[640px]:h-11"
                                  >
                                    <X size={14} aria-hidden="true" />
                                    {t("Tolak")}
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      ) : null}
                      {message.trace && message.trace.length > 0 ? (
                        <details className={workspaceStyles.trace}>
                          <summary className={workspaceStyles.traceSummary}>
                            {t("Alur agent")} ({message.trace.length})
                          </summary>
                          <ol className={workspaceStyles.traceList}>
                            {message.trace.map((step, index) => (
                              <li
                                key={`${step.stage}-${step.status}-${index}`}
                                className={workspaceStyles.traceItem}
                              >
                                <span
                                  className={`${workspaceStyles.traceDot} ${
                                    step.status === "failed"
                                      ? workspaceStyles.traceDotFailed
                                      : step.status === "skipped"
                                        ? workspaceStyles.traceDotMuted
                                        : ""
                                  }`}
                                  aria-hidden="true"
                                />
                                <span className="min-w-0">
                                  <span className={workspaceStyles.traceStage}>
                                    {step.stage}
                                  </span>
                                  : {step.detail}
                                </span>
                              </li>
                            ))}
                          </ol>
                        </details>
                      ) : null}
                      {message.from === "assistant" ? (
                        <AiActions content={message.text} />
                      ) : null}
                      {preferences.showTimestamps ? (
                        <time
                          className={`${workspaceStyles.bubbleTime} ${
                            message.from === "assistant"
                              ? "text-left"
                              : "text-right"
                          }`}
                          dateTime={new Date(message.at).toISOString()}
                        >
                          {timeFormat.format(message.at)}
                        </time>
                      ) : null}
                    </>
                  );

                  return message.from === "assistant" ? (
                    <article
                      key={message.id}
                      className={workspaceStyles.assistantRow}
                    >
                      <div
                        className={workspaceStyles.assistantMark}
                        aria-hidden="true"
                      >
                        <BrexaLogo size={18} />
                      </div>
                      <div className={workspaceStyles.assistantContent}>
                        <div
                          className={workspaceStyles.assistantMarkInline}
                          aria-hidden="true"
                        >
                          <span
                            className={workspaceStyles.assistantMarkInlineIcon}
                          >
                            <BrexaLogo size={14} />
                          </span>
                          <span>Brexa</span>
                        </div>
                        <div className={workspaceStyles.assistantBubble}>
                          <span className="sr-only">Brexa: </span>
                          {content}
                        </div>
                      </div>
                    </article>
                  ) : (
                    <div key={message.id} className={workspaceStyles.row}>
                      <div className={workspaceStyles.bubble}>{content}</div>
                    </div>
                  );
                })}
                {sending ? (
                  <div
                    className={workspaceStyles.assistantRow}
                    role="status"
                    aria-live="polite"
                  >
                    <div
                      className={workspaceStyles.assistantMark}
                      aria-hidden="true"
                    >
                      <BrexaLogo size={18} />
                    </div>
                    <div className={workspaceStyles.assistantContent}>
                      <div
                        className={workspaceStyles.assistantMarkInline}
                        aria-hidden="true"
                      >
                        <span
                          className={workspaceStyles.assistantMarkInlineIcon}
                        >
                          <BrexaLogo size={14} />
                        </span>
                        <span>Brexa</span>
                      </div>
                      <div className="flex items-center gap-2 py-0.5">
                        <MorphOrb active size={76} />
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="inline-flex items-center font-serif text-[15px] leading-[1.5] text-[var(--app-text)]">
                            <MorphThinkingLabel active />
                          </span>
                          <span className="text-[11.5px] leading-[1.4] text-[var(--app-muted)]">
                            {t(
                              user
                                ? "Brexa sedang menyusun jawaban..."
                                : "Brexa sedang mengetik...",
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <div className={workspaceStyles.composerWrap}>
            {attachments.length ? (
              <div
                className={workspaceStyles.pendingAttachments}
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
              id="chat-attachments"
              name="attachments"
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
              canSubmit={Boolean(user) && attachments.length > 0}
              canAttach={attachments.length < MAX_ATTACHMENTS}
              isSending={sending}
              enterToSend={preferences.enterToSend}
              isRecording={recording}
              recordingStarting={recordingStarting}
              onValueChange={setDraft}
              onSubmit={onSubmit}
              onKeyDown={onKeyDown}
              onAttach={() => fileInputRef.current?.click()}
              onVoiceNote={toggleVoiceRecording}
              onComposerFocus={onComposerFocus}
              onComposerBlur={onComposerBlur}
              onHint={onHint}
              onHintEnd={onIntentEnd}
            />
            {(!user && remainingFreePrompts !== null) ||
            !preferences.enterToSend ? (
              <div className={workspaceStyles.composerMeta}>
                {!user && remainingFreePrompts !== null ? (
                  <span className={workspaceStyles.quotaWrap}>
                    <span>
                      {remainingFreePrompts > 0
                        ? `${remainingFreePrompts} ${t(
                            "dari 10 prompt tamu tersisa",
                          )}`
                        : t("Prompt tamu habis. Masuk untuk melanjutkan.")}
                    </span>
                    {remainingFreePrompts > 0 ? (
                      <span
                        className={workspaceStyles.quotaMeter}
                        aria-hidden="true"
                      >
                        <span
                          className={workspaceStyles.quotaMeterFill}
                          style={{
                            width: `${Math.max(
                              0,
                              Math.min(100, remainingFreePrompts * 10),
                            )}%`,
                          }}
                        />
                      </span>
                    ) : null}
                  </span>
                ) : null}
                {!preferences.enterToSend ? (
                  <p className={workspaceStyles.metaHint}>
                    {t("Enter menambah baris. Ctrl + Enter mengirim pesan.")}
                  </p>
                ) : null}
              </div>
            ) : null}
            {attachments.length ? (
              <p className={workspaceStyles.fileNote}>
                {attachments.length}/{MAX_ATTACHMENTS} {t("lampiran")}.{" "}
                {t("Maks. 10 MB per file")}, {t("hanya pratinjau lokal")}.
              </p>
            ) : null}
            {attachmentNotice ? (
              <p
                className={`${workspaceStyles.notice} ${workspaceStyles.noticeError}`}
                role="alert"
              >
                {attachmentNotice}
              </p>
            ) : null}
            {notice ? (
              <p
                className={`${workspaceStyles.notice} ${
                  noticeIsError ? workspaceStyles.noticeError : ""
                }`}
                role={noticeIsError ? "alert" : "status"}
              >
                {t(notice)}
                {!user && remainingFreePrompts === 0 ? (
                  <>
                    {" "}
                    <Link
                      href="/auth/sign-in"
                      className="rounded-[4px] text-[var(--app-text)] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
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
              <p
                className={`${workspaceStyles.notice} ${workspaceStyles.noticeError}`}
                role="alert"
              >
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
      ) : active === "flow" ? (
        <FlowDesigner />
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
    </main>
  );
}
