"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { listCalendarEvents, listTasks } from "../../lib/api/backend";
import { useAppPreferences } from "../../lib/preferences";
import {
  VOICE_VIEW_LABELS,
  buildDataReply,
  detectDataIntent,
  detectLocalReply,
  findNavigationTarget,
  isExplainCurrentView,
  type AssistantLanguage,
  type VoiceViewId,
} from "../../lib/voice-assistant";

export type VoiceMode = "idle" | "listening" | "thinking" | "speaking";

export type VoiceMessage = {
  id: number;
  role: "user" | "assistant";
  content: string;
};

type RecognitionAlternative = { transcript: string };
type RecognitionResult = {
  isFinal: boolean;
  length: number;
  [index: number]: RecognitionAlternative;
};
type RecognitionEvent = {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
};
type RecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionConstructor = new () => RecognitionLike;
type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

const MALE_VOICE_NAME =
  /\b(male|pria|andika|ardi|damar|reza|david|mark|guy|george|james|daniel|alex|fred|rishi|aaron|arthur|gordon|ryan|thomas|william|john|paul|peter|roger|steffan|brian|christopher|eric|matthew|joey|justin|kevin|adam|nathan|leo|eduardo|jorge|diego|carlos|juan|pablo|alvaro|raul|enrique|miguel|eddy|reed|rocko|grandpa)\b/i;
const FEMALE_VOICE_NAME =
  /\b(female|wanita|perempuan|gadis|damayanti|siti|zira|hazel|samantha|victoria|karen|moira|tessa|fiona|susan|allison|ava|serena|kate|stephanie|monica|paulina|amelie|anna|ellen|joanna|salli|kendra|kimberly|nicole|jessica|aria|jenny|michelle|sara|sonia|libby|natasha|martha|nicky)\b/i;

export function isLikelyMaleVoice(voice: SpeechSynthesisVoice | undefined): boolean {
  if (!voice) return false;
  return MALE_VOICE_NAME.test(voice.name);
}

export function isIndonesianVoice(voice: SpeechSynthesisVoice | undefined): boolean {
  return Boolean(voice && voice.lang.toLowerCase().startsWith("id"));
}

export function isEnglishVoice(voice: SpeechSynthesisVoice | undefined): boolean {
  return Boolean(voice && voice.lang.toLowerCase().startsWith("en"));
}

/**
 * Urutan prioritas suara: bahasa yang dipilih aplikasi (Indonesia secara
 * default) selalu menang atas bahasa lain, baru kemudian preferensi suara pria.
 * Dengan begitu suara Indonesia tidak kalah oleh suara pria berbahasa Inggris.
 */
export function voicePriority(
  voice: SpeechSynthesisVoice,
  language: AssistantLanguage = "id",
): number {
  let score = 0;
  const lang = voice.lang.toLowerCase();
  if (lang.startsWith("id")) score += language === "id" ? 60 : 8;
  else if (lang.startsWith("en")) score += language === "en" ? 50 : 4;
  if (MALE_VOICE_NAME.test(voice.name)) score += 10;
  if (FEMALE_VOICE_NAME.test(voice.name)) score -= 6;
  if (/\b(natural|neural|online)\b/i.test(voice.name)) score += 2;
  return score;
}

export function sortVoices(
  voices: SpeechSynthesisVoice[],
  language: AssistantLanguage = "id",
): SpeechSynthesisVoice[] {
  return [...voices].sort(
    (left, right) => voicePriority(right, language) - voicePriority(left, language),
  );
}

type VoiceSessionOptions = {
  activeView: string;
  userId: string | null;
  onNavigate: (id: string) => void;
  onOpenSidebar: () => void;
};

export type VoiceSession = {
  open: boolean;
  setOpen: (open: boolean) => void;
  mode: VoiceMode;
  sessionActive: boolean;
  messages: VoiceMessage[];
  error: string | null;
  voices: SpeechSynthesisVoice[];
  selectedVoiceURI: string;
  setSelectedVoiceURI: (uri: string) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  spokenText: string;
  spokenCharIndex: number;
  toggleSession: () => void;
  stopSession: () => void;
  sendText: (text: string) => void;
};

export function useVoiceSession({
  activeView,
  userId,
  onNavigate,
  onOpenSidebar,
}: VoiceSessionOptions): VoiceSession {
  const preferences = useAppPreferences();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [mode, setMode] = useState<VoiceMode>("idle");
  const [sessionActive, setSessionActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURIState] = useState("");
  const [soundEnabled, setSoundEnabledState] = useState(true);
  const [spokenText, setSpokenText] = useState("");
  const [spokenCharIndex, setSpokenCharIndex] = useState(0);

  const messagesRef = useRef<VoiceMessage[]>([]);
  const soundEnabledRef = useRef(true);
  const messageIdRef = useRef(0);
  const recognitionRef = useRef<RecognitionLike | null>(null);
  const sessionActiveRef = useRef(false);
  const processingRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const turnCounterRef = useRef(0);
  const speakSeqRef = useRef(0);
  const speakingRef = useRef(false);
  const speechRequestRef = useRef<AbortController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const speechWatchdogRef = useRef<number | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const selectedVoiceURIStateRef = useRef("");
  const languageRef = useRef<AssistantLanguage>(preferences.language);
  const chatProviderRef = useRef(preferences.chatProvider);
  const userIdRef = useRef<string | null>(userId);
  const activeViewRef = useRef(activeView);
  const onNavigateRef = useRef(onNavigate);
  const onOpenSidebarRef = useRef(onOpenSidebar);
  const startRecognitionRef = useRef<() => void>(() => {});
  const handleMessageRef = useRef<(text: string) => void>(() => {});

  useEffect(() => {
    languageRef.current = preferences.language;
    chatProviderRef.current = preferences.chatProvider;
    userIdRef.current = userId;
    activeViewRef.current = activeView;
    onNavigateRef.current = onNavigate;
    onOpenSidebarRef.current = onOpenSidebar;
  }, [
    activeView,
    onNavigate,
    onOpenSidebar,
    preferences.chatProvider,
    preferences.language,
    userId,
  ]);

  const appendMessage = useCallback(
    (role: VoiceMessage["role"], content: string) => {
      messageIdRef.current += 1;
      const next = [...messagesRef.current, { id: messageIdRef.current, role, content }];
      messagesRef.current = next;
      setMessages(next);
    },
    [],
  );

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const clearAudioOutput = useCallback(() => {
    const audio = audioRef.current;
    audioRef.current = null;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      audio.onplay = null;
      audio.pause();
      audio.removeAttribute("src");
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }, []);

  const cancelSpeechOutput = useCallback(() => {
    speechRequestRef.current?.abort();
    speechRequestRef.current = null;
    clearAudioOutput();
    if (speechWatchdogRef.current !== null) {
      window.clearTimeout(speechWatchdogRef.current);
      speechWatchdogRef.current = null;
    }
  }, [clearAudioOutput]);

  const stopRecognition = useCallback(() => {
    clearRestartTimer();
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    if (!recognition) return;
    try {
      recognition.abort();
    } catch {
      // Abaikan bila recognition belum berjalan.
    }
  }, [clearRestartTimer]);

  const stopSession = useCallback(() => {
    sessionActiveRef.current = false;
    processingRef.current = false;
    speakingRef.current = false;
    turnCounterRef.current += 1;
    speakSeqRef.current += 1;
    stopRecognition();
    cancelSpeechOutput();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpokenText("");
    setSpokenCharIndex(0);
    setSessionActive(false);
    setMode("idle");
  }, [cancelSpeechOutput, stopRecognition]);

  const startRecognition = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!sessionActiveRef.current || processingRef.current || !recognition) {
      return;
    }
    if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      window.speechSynthesis.speaking
    ) {
      return;
    }
    try {
      recognition.start();
      setMode("listening");
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === "InvalidStateError") {
        return;
      }
      sessionActiveRef.current = false;
      setSessionActive(false);
      setMode("idle");
      setError(
        "Mikrofon tidak bisa dimulai. Coba tekan tombol mikrofon lagi.",
      );
    }
  }, []);

  useEffect(() => {
    startRecognitionRef.current = startRecognition;
  }, [startRecognition]);

  const speak = useCallback(
    (text: string, onEnd?: () => void) => {
      const synth =
        typeof window !== "undefined" && "speechSynthesis" in window
          ? window.speechSynthesis
          : undefined;
      if (!soundEnabledRef.current) {
        setSpokenText("");
        setSpokenCharIndex(0);
        onEnd?.();
        if (sessionActiveRef.current && !processingRef.current) {
          startRecognitionRef.current();
        } else if (!sessionActiveRef.current) {
          setMode("idle");
        }
        return;
      }

      speakSeqRef.current += 1;
      const seq = speakSeqRef.current;
      cancelSpeechOutput();
      synth?.cancel();
      setSpokenText(text);
      setSpokenCharIndex(0);

      let finished = false;
      const finish = () => {
        if (finished || seq !== speakSeqRef.current) return;
        finished = true;
        speakingRef.current = false;
        if (speechWatchdogRef.current !== null) {
          window.clearTimeout(speechWatchdogRef.current);
          speechWatchdogRef.current = null;
        }
        speechRequestRef.current = null;
        clearAudioOutput();
        setSpokenText("");
        setSpokenCharIndex(0);
        onEnd?.();
        if (sessionActiveRef.current && !processingRef.current) {
          startRecognitionRef.current();
        } else if (!sessionActiveRef.current) {
          setMode("idle");
        }
      };

      let fallbackStarted = false;
      const fallbackToDeviceVoice = (reason: string) => {
        if (seq !== speakSeqRef.current || fallbackStarted) return;
        fallbackStarted = true;
        clearAudioOutput();
        setError(reason);
        const languagePrefix = languageRef.current === "en" ? "en" : "id";
        const selected = voicesRef.current.find(
          (voice) => voice.voiceURI === selectedVoiceURIStateRef.current,
        );
        const preferred =
          selected?.lang.toLowerCase().startsWith(languagePrefix)
            ? selected
            : voicesRef.current.find((voice) =>
                voice.lang.toLowerCase().startsWith(languagePrefix),
              );
        if (!synth || !preferred) {
          finish();
          return;
        }

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = preferred;
        utterance.lang = preferred.lang;
        utterance.rate = 1.04;
        utterance.pitch = isLikelyMaleVoice(preferred) ? 0.85 : 0.95;
        utterance.volume = 1;
        utterance.onstart = () => {
          if (seq === speakSeqRef.current) setMode("speaking");
        };
        utterance.onboundary = (event) => {
          if (seq === speakSeqRef.current) setSpokenCharIndex(event.charIndex);
        };
        utterance.onend = finish;
        utterance.onerror = finish;
        setMode("thinking");
        speechWatchdogRef.current = window.setTimeout(
          finish,
          Math.min(15_000, Math.max(2_500, text.length * 80)),
        );
        try {
          synth.speak(utterance);
        } catch {
          finish();
        }
      };

      speakingRef.current = true;
      setMode("thinking");
      const controller = new AbortController();
      speechRequestRef.current = controller;
      void fetch("/api/voice/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language: languageRef.current }),
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) {
            const payload: unknown = await response.json().catch(() => null);
            const message =
              typeof payload === "object" &&
              payload !== null &&
              "error" in payload &&
              typeof payload.error === "string"
                ? payload.error
                : "Suara natural belum bisa dibuat. Coba lagi sebentar.";
            fallbackToDeviceVoice(message);
            return;
          }
          const audioBlob = await response.blob();
          if (seq !== speakSeqRef.current) return;
          const audioUrl = URL.createObjectURL(audioBlob);
          audioUrlRef.current = audioUrl;
          const audio = new Audio(audioUrl);
          audioRef.current = audio;
          audio.onplay = () => {
            if (seq === speakSeqRef.current) setMode("speaking");
          };
          audio.ontimeupdate = () => {
            if (seq !== speakSeqRef.current || !Number.isFinite(audio.duration)) return;
            setSpokenCharIndex(
              Math.floor((audio.currentTime / audio.duration) * text.length),
            );
          };
          audio.onended = finish;
          audio.onerror = () =>
            fallbackToDeviceVoice("Audio natural gagal diputar. Memakai suara perangkat jika tersedia.");
          speechRequestRef.current = null;
          speechWatchdogRef.current = window.setTimeout(
            finish,
            Math.min(60_000, Math.max(8_000, text.length * 220)),
          );
          try {
            await audio.play();
          } catch {
            fallbackToDeviceVoice(
              "Audio natural tidak dapat diputar oleh browser. Memakai suara perangkat jika tersedia.",
            );
          }
        })
        .catch((reason: unknown) => {
          if (controller.signal.aborted || seq !== speakSeqRef.current) return;
          fallbackToDeviceVoice(
            reason instanceof Error
              ? "Suara natural tidak dapat dijangkau. Memakai suara perangkat jika tersedia."
              : "Suara natural gagal diputar. Memakai suara perangkat jika tersedia.",
          );
        });
    },
    [cancelSpeechOutput, clearAudioOutput],
  );

  const releaseTurn = useCallback((turnId: number) => {
    if (turnId === turnCounterRef.current) {
      processingRef.current = false;
    }
  }, []);

  const handleMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || processingRef.current) return;
      processingRef.current = true;
      const turnId = ++turnCounterRef.current;
      setError(null);
      appendMessage("user", text);

      const lang = languageRef.current;
      const release = () => releaseTurn(turnId);
      const replyAndSpeak = (reply: string) => {
        appendMessage("assistant", reply);
        speak(reply, release);
      };

      const target = findNavigationTarget(text);
      if (target === "sidebar") {
        const reply =
          lang === "en"
            ? "Okay, opening the navigation menu now."
            : "Baik, aku buka menu navigasi sekarang.";
        replyAndSpeak(reply);
        setOpen(false);
        onOpenSidebarRef.current();
        return;
      }
      if (target) {
        const label = VOICE_VIEW_LABELS[target as VoiceViewId][lang];
        const reply =
          lang === "en"
            ? `Opening ${label}.`
            : `Baik, aku buka halaman ${label}.`;
        onNavigateRef.current(target);
        replyAndSpeak(reply);
        return;
      }

      const dataIntent = detectDataIntent(text);
      if (dataIntent) {
        setMode("thinking");
        if (!userIdRef.current) {
          replyAndSpeak(
            lang === "en"
              ? "Sign in first so I can read your saved tasks and schedule. I only answer from your own data."
              : "Masuk dulu supaya aku bisa membaca tugas dan jadwalmu. Aku hanya menjawab dari data yang tersimpan di akunmu.",
          );
          return;
        }
        try {
          const [tasks, events] = await Promise.all([
            listTasks(),
            listCalendarEvents(),
          ]);
          if (turnId !== turnCounterRef.current) return;
          const reply = buildDataReply(dataIntent, { tasks, events }, new Date(), lang);
          replyAndSpeak(reply);
        } catch (reason) {
          if (turnId !== turnCounterRef.current) return;
          const detail =
            reason instanceof Error && reason.message.trim()
              ? ` ${reason.message.trim()}`
              : "";
          const reply =
            lang === "en"
              ? `I couldn't read your tasks and schedule right now.${detail}`
              : `Aku belum bisa membaca data tugas dan jadwalmu sekarang.${detail}`;
          setError(reply);
          appendMessage("assistant", reply);
          speak(reply, release);
        }
        return;
      }

      const localReply = detectLocalReply(text, lang);
      if (localReply) {
        replyAndSpeak(localReply);
        return;
      }

      setMode("thinking");
      try {
        const currentView = VOICE_VIEW_LABELS[activeViewRef.current as VoiceViewId]?.[lang] ?? "BrekVerse AI";
        const contextPrompt = isExplainCurrentView(text)
          ? lang === "en"
            ? `The user is currently on the ${currentView} page in BrekVerse AI. Briefly explain what this page is for and what they can do there. Do not claim unavailable features. User request: ${text}`
            : `Pengguna sedang berada di halaman ${currentView} pada BrekVerse AI. Jelaskan kegunaan halaman ini secara ringkas dan langkah yang bisa dilakukan di sana. Jangan mengklaim fitur yang tidak tersedia. Permintaan pengguna: ${text}`
          : text;
        const requestMessages = [
          ...messagesRef.current
            .slice(0, -1)
            .slice(-8)
            .map(({ role, content }) => ({ role, content })),
          { role: "user" as const, content: contextPrompt },
        ].slice(-10);
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: requestMessages,
            mode: "voice",
            language: lang,
            ...(chatProviderRef.current !== "auto"
              ? { provider: chatProviderRef.current }
              : {}),
          }),
        });
        const payload: unknown = await response.json().catch(() => null);
        if (turnId !== turnCounterRef.current) return;
        if (
          !response.ok ||
          typeof payload !== "object" ||
          payload === null ||
          !("reply" in payload) ||
          typeof payload.reply !== "string" ||
          !payload.reply.trim()
        ) {
          const errorMessage =
            typeof payload === "object" &&
            payload !== null &&
            "error" in payload &&
            typeof payload.error === "string"
              ? payload.error
              : "Brexa belum bisa menjawab. Coba lagi sebentar.";
          throw new Error(errorMessage);
        }
        replyAndSpeak(payload.reply.trim());
      } catch (reason) {
        if (turnId !== turnCounterRef.current) return;
        const message =
          reason instanceof Error
            ? reason.message
            : "Brexa belum bisa menjawab. Coba lagi sebentar.";
        setError(message);
        appendMessage("assistant", message);
        speak(message, release);
      }
    },
    [appendMessage, releaseTurn, speak],
  );
  useEffect(() => {
    handleMessageRef.current = (text) => {
      void handleMessage(text);
    };
  }, [handleMessage]);

  const setSelectedVoiceURI = useCallback((uri: string) => {
    selectedVoiceURIStateRef.current = uri;
    setSelectedVoiceURIState(uri);
  }, []);

  useEffect(() => {
    const synth =
      typeof window !== "undefined" && "speechSynthesis" in window
        ? window.speechSynthesis
        : undefined;
    if (!synth) return;

    const updateVoices = () => {
      const available = synth.getVoices();
      voicesRef.current = available;
      setVoices(available);
      const current = selectedVoiceURIStateRef.current;
      const languagePrefix = languageRef.current === "en" ? "en" : "id";
      const currentVoice = available.find((voice) => voice.voiceURI === current);
      if (
        currentVoice &&
        currentVoice.lang.toLowerCase().startsWith(languagePrefix)
      ) {
        return;
      }
      selectedVoiceURIStateRef.current = "";
      setSelectedVoiceURIState("");
    };
    updateVoices();
    const timer = window.setTimeout(updateVoices, 0);
    synth.addEventListener("voiceschanged", updateVoices);
    return () => {
      window.clearTimeout(timer);
      synth.removeEventListener("voiceschanged", updateVoices);
    };
  }, []);

  // Saat bahasa aplikasi berubah, pilih ulang suara yang sesuai bila pengguna
  // belum memilih suara dengan bahasa yang sama.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const available = voicesRef.current;
      if (available.length === 0) return;
      const target = preferences.language === "en" ? "en" : "id";
      const current = available.find(
        (voice) => voice.voiceURI === selectedVoiceURIStateRef.current,
      );
      if (current && current.lang.toLowerCase().startsWith(target)) return;
      selectedVoiceURIStateRef.current = "";
      setSelectedVoiceURIState("");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [preferences.language]);

  useEffect(() => {
    const language = preferences.language === "en" ? "en-US" : "id-ID";
    if (recognitionRef.current) {
      recognitionRef.current.lang = language;
    }
    if (!sessionActiveRef.current || processingRef.current) return;

    clearRestartTimer();
    try {
      recognitionRef.current?.abort();
    } catch {
      // Recognition mungkin sudah berhenti sendiri.
    }
    restartTimerRef.current = window.setTimeout(() => {
      restartTimerRef.current = null;
      startRecognitionRef.current();
    }, 500);
  }, [clearRestartTimer, preferences.language]);

  useEffect(() => {
    if (!navigator.mediaDevices?.addEventListener) return;

    const handleDeviceChange = () => {
      if (!sessionActiveRef.current) return;
      clearRestartTimer();
      setError(
        "Perangkat mikrofon atau suara berubah. Brexa sedang menyambungkan kembali...",
      );
      try {
        recognitionRef.current?.abort();
      } catch {
        // Recognition mungkin sudah berhenti sendiri.
      }
      restartTimerRef.current = window.setTimeout(() => {
        restartTimerRef.current = null;
        setError(null);
        startRecognitionRef.current();
      }, 900);
    };

    navigator.mediaDevices.addEventListener("devicechange", handleDeviceChange);
    return () =>
      navigator.mediaDevices.removeEventListener("devicechange", handleDeviceChange);
  }, [clearRestartTimer]);

  useEffect(
    () => () => {
      sessionActiveRef.current = false;
      speakingRef.current = false;
      turnCounterRef.current += 1;
      speakSeqRef.current += 1;
      clearRestartTimer();
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      try {
        recognition?.abort();
      } catch {
        // Abaikan saat unmount.
      }
      cancelSpeechOutput();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    },
    [cancelSpeechOutput, clearRestartTimer],
  );

  const toggleSession = useCallback(() => {
    if (sessionActiveRef.current) {
      stopSession();
      return;
    }

    const speechWindow = window as SpeechWindow;
    const Recognition =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setError(
        "Browser ini belum mendukung pengenalan suara. Kamu tetap bisa mengetik.",
      );
      return;
    }

    stopRecognition();
    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = languageRef.current === "id" ? "id-ID" : "en-US";
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .slice(event.resultIndex)
        .filter((result) => result.isFinal)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (transcript) {
        setMode("thinking");
        handleMessageRef.current(transcript);
      }
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        sessionActiveRef.current = false;
        setSessionActive(false);
        setMode("idle");
        setError(
          "Izin mikrofon ditolak. Izinkan mikrofon di browser untuk ngobrol suara.",
        );
      } else if (event.error === "no-speech" || event.error === "aborted") {
        // onend akan memulai kembali sesi secara otomatis.
        return;
      } else if (event.error === "audio-capture") {
        setError(
          "Mikrofon berganti atau sedang dipakai aplikasi lain. Pilih ulang perangkat audio lalu tunggu Brexa menyambungkan kembali.",
        );
      } else if (event.error === "network") {
        setError(
          "Layanan pengenalan suara sedang terputus. Menyambungkan ulang...",
        );
      } else {
        setError("Mikrofon mengalami kendala. Brexa mencoba menyambungkan kembali.");
      }
    };
    recognition.onend = () => {
      if (
        sessionActiveRef.current &&
        !processingRef.current &&
        !window.speechSynthesis?.speaking
      ) {
        clearRestartTimer();
        restartTimerRef.current = window.setTimeout(() => {
          restartTimerRef.current = null;
          setError((current) =>
            current?.startsWith("Layanan pengenalan suara") ||
            current?.startsWith("Mikrofon berganti")
              ? null
              : current,
          );
          startRecognitionRef.current();
        }, 700);
      }
    };
    recognitionRef.current = recognition;
    sessionActiveRef.current = true;
    setSessionActive(true);
    setError(null);
    startRecognitionRef.current();
  }, [clearRestartTimer, stopRecognition, stopSession]);

  const sendText = useCallback((text: string) => {
    void handleMessageRef.current(text);
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    soundEnabledRef.current = enabled;
    setSoundEnabledState(enabled);
    if (enabled || typeof window === "undefined") return;
    cancelSpeechOutput();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpokenText("");
    setSpokenCharIndex(0);
    if (!speakingRef.current) return;
    // Hentikan giliran bicara yang sedang berjalan tanpa membatalkan jawaban
    // yang masih diambil dari server.
    speakingRef.current = false;
    speakSeqRef.current += 1;
    processingRef.current = false;
    turnCounterRef.current += 1;
    setMode(sessionActiveRef.current ? "listening" : "idle");
    if (sessionActiveRef.current) {
      window.setTimeout(() => startRecognitionRef.current(), 0);
    }
  }, [cancelSpeechOutput]);

  return {
    open,
    setOpen,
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
  };
}
