"use client";

import {
  ArrowLeft,
  LoaderCircle,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { useUser } from "@/features/auth/hooks/use-user";
import { useTranslate } from "@/lib/i18n";
import { useAppPreferences } from "@/lib/preferences";
import { ParticleAgent, type ParticleAgentState } from "./particle-agent";
import {
  isIndonesianVoice,
  sortVoices,
  useVoiceSession,
  type VoiceMessage,
  type VoiceSession,
} from "./use-voice-session";

/** Kalimat yang sedang diucapkan, dipilih dari posisi karakter boundary. */
function currentSentence(text: string, charIndex: number): string {
  const segments = text.match(/[^.!?…\n]+[.!?…]*\s*/g);
  if (!segments || segments.length <= 1) return text.trim();
  let offset = 0;
  for (const segment of segments) {
    if (charIndex < offset + segment.length) return segment.trim();
    offset += segment.length;
  }
  return segments[segments.length - 1].trim();
}

function statusLabel(t: (source: string) => string, session: VoiceSession): string {
  if (session.mode === "listening") return t("Mendengarkan");
  if (session.mode === "thinking") return t("Sedang berpikir");
  if (session.mode === "speaking") return t("Brexa sedang berbicara");
  if (session.sessionActive) return t("Sesi suara aktif");
  return t("Siap ngobrol");
}

function figureState(session: VoiceSession): ParticleAgentState {
  if (session.mode === "thinking") return "thinking";
  if (session.mode === "speaking") return "speaking";
  if (session.mode === "listening" || session.sessionActive) return "listening";
  if (session.error) return "error";
  return "idle";
}

const subscribeSynthSupport = () => () => {};
const getSynthSupport = () =>
  typeof window !== "undefined" && "Audio" in window;
const getSynthSupportOnServer = () => true;

function lastAssistantMessage(messages: VoiceMessage[]): VoiceMessage | undefined {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === "assistant") return messages[index];
  }
  return undefined;
}

export default function BrexaStage() {
  const router = useRouter();
  const t = useTranslate();
  const user = useUser();
  const { language } = useAppPreferences();
  const [draft, setDraft] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const synthSupported = useSyncExternalStore(
    subscribeSynthSupport,
    getSynthSupport,
    getSynthSupportOnServer,
  );
  const backFallbackRef = useRef<number | null>(null);
  const historyEndRef = useRef<HTMLDivElement>(null);

  const onNavigate = useCallback(
    (id: string) => {
      router.push(`/${id}`);
    },
    [router],
  );

  const onOpenSidebar = useCallback(() => {
    router.push("/chat");
  }, [router]);

  const session = useVoiceSession({
    activeView: "brexa",
    userId: user?.id ?? null,
    onNavigate,
    onOpenSidebar,
  });

  const {
    mode,
    sessionActive,
    messages,
    error,
    voices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    soundEnabled,
    setSoundEnabled,
    spokenText,
    spokenCharIndex,
    toggleSession,
    stopSession,
    sendText,
  } = session;

  useEffect(() => {
    if (!historyOpen) return;
    historyEndRef.current?.scrollIntoView({ block: "end" });
  }, [historyOpen, messages]);

  useEffect(
    () => () => {
      if (backFallbackRef.current !== null) {
        window.clearTimeout(backFallbackRef.current);
      }
    },
    [],
  );

  const goBack = () => {
    if (sessionActive || mode !== "idle") stopSession();
    router.back();
    if (backFallbackRef.current !== null) {
      window.clearTimeout(backFallbackRef.current);
    }
    // Bila halaman dibuka langsung tanpa riwayat, kembali ke ruang chat.
    backFallbackRef.current = window.setTimeout(() => {
      backFallbackRef.current = null;
      router.push("/chat");
    }, 600);
  };

  const submitText = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || mode === "thinking" || mode === "speaking") return;
    setDraft("");
    sendText(text);
  };

  const toggleSound = () => {
    if (!synthSupported) return;
    setSoundEnabled(!soundEnabled);
  };

  const selectedVoice = voices.find(
    (voice) => voice.voiceURI === selectedVoiceURI,
  );
  const sortedVoices = sortVoices(voices, language);
  const indonesianVoices = sortedVoices.filter((voice) =>
    isIndonesianVoice(voice),
  );
  const otherVoices =
    language === "en"
      ? sortedVoices.filter((voice) => !isIndonesianVoice(voice))
      : [];

  const lastAssistant = lastAssistantMessage(messages);
  const isSpeaking = mode === "speaking" && Boolean(spokenText);
  const caption = isSpeaking
    ? currentSentence(spokenText, spokenCharIndex)
    : lastAssistant?.content ||
      `${t("Hai! Aku Brexa.")} ${t("Mau ngobrol apa hari ini?")}`;
  const busy = mode === "thinking" || mode === "speaking";
  const status = statusLabel(t, session);
  const agentState = figureState(session);

  return (
    <main
      className="relative flex h-dvh flex-col overflow-hidden overscroll-none bg-black text-white [color-scheme:dark] selection:bg-white selection:text-black"
      aria-label={t("Halaman obrolan suara Brexa")}
    >
      <header className="pointer-events-none relative z-20 flex shrink-0 items-center justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        <button
          type="button"
          onClick={goBack}
          aria-label={t("Kembali ke halaman sebelumnya")}
          title={t("Kembali")}
          className="pointer-events-auto grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-white/15 bg-white/[0.04] text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
        >
          <ArrowLeft size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>

        <span className="text-[11px] font-medium tracking-[0.22em] text-white/45 uppercase">
          Brexa
        </span>

        <span className="size-11" aria-hidden="true" />
      </header>

      <section className="flex min-h-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1">
          <ParticleAgent
            state={agentState}
            followCursor={agentState === "idle"}
            className="h-full w-full"
            slotClassName="h-[94%] w-full"
          />
        </div>

        <div className="relative z-10 shrink-0 px-5 pb-3 sm:pb-5">
          <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-2.5">
            <div
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] text-white/70"
            >
              {mode === "thinking" ? (
                <LoaderCircle
                  size={12}
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
              ) : mode === "speaking" ? (
                <Volume2 size={12} aria-hidden="true" />
              ) : (
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${
                    sessionActive || mode === "listening"
                      ? "bg-emerald-300 motion-safe:animate-pulse"
                      : agentState === "error"
                        ? "bg-amber-300"
                        : "bg-white/40"
                  }`}
                />
              )}
              {status}
            </div>

            <div
              role="group"
              aria-label={t("Subtitle Brexa")}
              data-brexa-subtitle=""
              className="max-h-[24dvh] w-full"
            >
              <p
                aria-live="polite"
                aria-atomic="true"
                className="m-0 max-h-[24dvh] min-h-[3.5rem] overflow-y-auto text-center font-serif text-[1.05rem] leading-[1.6] text-pretty text-white/90 sm:text-[1.3rem]"
              >
                {caption}
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-20 shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
        {historyOpen ? (
          <section
            aria-label={t("Riwayat obrolan")}
            className="mx-auto mb-3 flex max-h-[38dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a0a]"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-white/10 py-1.5 pr-2 pl-4">
              <h2 className="m-0 text-[11px] font-medium tracking-[0.08em] text-white/55 uppercase">
                {t("Riwayat obrolan")}
              </h2>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label={t("Tutup riwayat obrolan")}
                className="grid size-11 cursor-pointer place-items-center rounded-full text-white/65 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
              {messages.length === 0 ? (
                <p className="m-0 text-center text-[13px] leading-relaxed text-white/55">
                  {t(
                    "Belum ada obrolan. Mulai dengan suara atau ketik pesan di bawah.",
                  )}
                </p>
              ) : (
                <ol className="m-0 flex list-none flex-col gap-3 p-0">
                  {messages.map((message) => (
                    <li
                      key={message.id}
                      className={`flex max-w-[88%] flex-col gap-1 ${
                        message.role === "user" ? "self-end items-end" : "self-start items-start"
                      }`}
                    >
                      <span className="text-[10.5px] font-medium tracking-[0.08em] text-white/45 uppercase">
                        {message.role === "user" ? t("Kamu") : "Brexa"}
                      </span>
                      <p
                        className={`m-0 rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap ${
                          message.role === "user"
                            ? "rounded-br-md border border-white/10 bg-white/[0.08] text-white/90"
                            : "rounded-bl-md border border-white/10 text-white/75"
                        }`}
                      >
                        {message.content}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
              <div ref={historyEndRef} />
            </div>
          </section>
        ) : null}

        <div className="mx-auto w-full max-w-2xl">
          {error ? (
            <p
              role="alert"
              className="mb-2 rounded-xl border border-amber-200/25 bg-amber-200/[0.07] px-3.5 py-2.5 text-center text-[12px] leading-relaxed text-amber-100"
            >
              {t(error)}
            </p>
          ) : null}

          {!synthSupported ? (
            <p
              role="status"
              className="mb-2 text-center text-[11px] leading-relaxed text-white/55"
            >
              {t(
                "Suara belum didukung di browser ini. Jawaban tetap muncul sebagai teks.",
              )}
            </p>
          ) : null}

          <form
            onSubmit={submitText}
            className="flex w-full items-center gap-2"
          >
            <button
              type="button"
              onClick={sessionActive ? stopSession : toggleSession}
              aria-pressed={sessionActive}
              aria-label={
                sessionActive ? t("Akhiri sesi") : t("Mulai ngobrol suara")
              }
              title={sessionActive ? t("Akhiri sesi") : t("Mulai ngobrol suara")}
              className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 ${
                sessionActive
                  ? "border-white bg-white text-black hover:bg-white/90"
                  : "border-white/15 bg-white/[0.04] text-white/85 hover:bg-white/10 hover:text-white"
              }`}
            >
              {sessionActive ? (
                <MicOff size={17} aria-hidden="true" />
              ) : (
                <Mic size={17} aria-hidden="true" />
              )}
            </button>

            <div className="flex min-h-12 min-w-0 flex-1 items-center rounded-full border border-white/15 bg-white/[0.04] pr-0.5 pl-4 transition-colors focus-within:border-white/40">
              <input
                value={draft}
                onChange={(event) => setDraft(event.currentTarget.value)}
                placeholder={t("Tanya Brexa")}
                aria-label={t("Pesan untuk Brexa")}
                autoComplete="off"
                enterKeyHint="send"
                className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/45"
              />
              <button
                type="submit"
                disabled={!draft.trim() || busy}
                aria-label={t("Kirim pesan")}
                className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white text-black transition-colors hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/35"
              >
                {mode === "thinking" ? (
                  <LoaderCircle
                    size={17}
                    aria-hidden="true"
                    className="animate-spin motion-reduce:animate-none"
                  />
                ) : (
                  <Send size={16} aria-hidden="true" />
                )}
              </button>
            </div>
          </form>

          <div className="mt-2 flex w-full items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              disabled={!synthSupported}
              aria-pressed={soundEnabled}
              aria-label={
                soundEnabled
                  ? t("Matikan suara Brexa")
                  : t("Nyalakan suara Brexa")
              }
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-white/15 px-3.5 text-[12px] text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {soundEnabled ? (
                <Volume2 size={15} aria-hidden="true" />
              ) : (
                <VolumeX size={15} aria-hidden="true" />
              )}
              <span>{soundEnabled ? t("Suara aktif") : t("Suara mati")}</span>
            </button>

            <label className="min-w-0 flex-1">
              <span className="sr-only">{t("Pilih suara Brexa")}</span>
              <select
                value={selectedVoiceURI}
                onChange={(event) =>
                  setSelectedVoiceURI(event.currentTarget.value)
                }
                disabled={!soundEnabled || !synthSupported}
                aria-label={t("Pilih suara Brexa")}
                title={
                  selectedVoice
                    ? `${selectedVoice.name} (${selectedVoice.lang})`
                    : language === "id"
                      ? t("Bahasa Indonesia — Ardi Neural")
                      : t("English — Guy Neural (aksen Amerika)")
                }
                className="h-11 w-full min-w-0 cursor-pointer truncate rounded-full border border-white/15 bg-black px-3.5 text-[12px] text-white/80 outline-none transition-colors hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <option value="">
                  {language === "id"
                    ? t("Bahasa Indonesia — Ardi Neural")
                    : t("English — Guy Neural (aksen Amerika)")}
                </option>
                {indonesianVoices.length > 0 ? (
                  <optgroup label={t("Bahasa Indonesia")}>
                    {indonesianVoices.map((voice) => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                {otherVoices.length > 0 ? (
                  <optgroup label={t("Bahasa lain")}>
                    {otherVoices.map((voice) => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </optgroup>
                ) : null}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setHistoryOpen((open) => !open)}
              aria-expanded={historyOpen}
              aria-label={
                historyOpen
                  ? t("Sembunyikan riwayat obrolan")
                  : t("Tampilkan riwayat obrolan")
              }
              title={t("Riwayat obrolan")}
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-white/15 px-3.5 text-[12px] text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
            >
              <MessageSquare size={15} aria-hidden="true" />
              <span className={messages.length === 0 ? "hidden" : "sm:inline"}>
                {t("Riwayat")}
              </span>
              {messages.length > 0 ? (
                <span
                  className="rounded-full bg-white/10 px-1.5 text-[10px] leading-5 text-white/70"
                  aria-hidden="true"
                >
                  {messages.length}
                </span>
              ) : null}
            </button>
          </div>

        </div>
      </footer>
    </main>
  );
}
