"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "./sidebar";
import Workspace from "./workspace";
import AuthDialog from "@/features/auth/components/auth-dialog";
import VoiceChatDialog from "./chat/voice-chat-dialog";
import VoiceIndicator from "./chat/voice-indicator";
import { useVoiceSession } from "./chat/use-voice-session";
import type {
  RobotEmotion,
  RobotIntent,
  RobotTapTarget,
  ScreenPoint,
} from "./chat/robot-scene";

// Three.js + RobotScene dimuat terpisah agar bundle awal tetap ringan.
const RobotScene = dynamic(() => import("./chat/robot-scene"), {
  ssr: false,
  loading: () => null,
});
import {
  COMPOSER_LINE,
  CONTROL_HINTS,
  DETAIL_LINES,
  GREETING_HELLO,
  GREETING_INTRO,
  HOVER_LINES,
  ROBOT_NAME,
} from "../lib/robot-copy";
import {
  getPreferences,
  resetPreferences,
  useAppPreferences,
} from "../lib/preferences";
import { useUser } from "@/features/auth/hooks/use-user";
import { signOutCurrentUser } from "@/features/auth/services/auth.service";
import { useTranslate } from "../lib/i18n";

const speechDuration = (message: string) =>
  Math.min(14000, Math.max(3200, message.length * 34));

const COMPACT_QUERY = "(max-width: 640px)";
const subscribeCompact = (onChange: () => void) => {
  const mediaQuery = window.matchMedia(COMPACT_QUERY);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
};
const getCompactSnapshot = () => window.matchMedia(COMPACT_QUERY).matches;
const getCompactServerSnapshot = () => false;

const EXPLAIN_ANCHOR: ScreenPoint = { x: 0.74, y: 0.38 };
const GREETING_ANCHOR: ScreenPoint = { x: 0.6, y: 0.58 };

const clampAnchor = (x: number, y: number): ScreenPoint => ({
  x: Math.min(0.92, Math.max(0.08, x)),
  y: Math.min(0.88, Math.max(0.12, y)),
});

/** Titik di samping sebuah elemen (dipakai robot untuk menunjuk menu/ikon). */
function anchorNearRect(rect: DOMRect): ScreenPoint {
  const vw = Math.max(window.innerWidth, 1);
  const vh = Math.max(window.innerHeight, 1);
  let x = (rect.right + 64) / vw;
  if (x > 0.88) x = (rect.left - 64) / vw;
  return clampAnchor(x, rect.top / vh - 0.1);
}

/** Titik tepat di atas pojok kanan kotak chat, supaya Brexa benar-benar dekat. */
function anchorAboveComposer(rect: DOMRect): ScreenPoint {
  const vw = Math.max(window.innerWidth, 1);
  const vh = Math.max(window.innerHeight, 1);
  return clampAnchor(
    Math.min(0.82, rect.right / vw - 0.05),
    rect.top / vh - 0.09
  );
}

export default function Page() {
  const router = useRouter();
  const pathname = usePathname();
  const active = pathname === "/" ? "chat" : pathname.split("/")[1];
  const [navOpen, setNavOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [chatKey, setChatKey] = useState(0);
  const [robotMessage, setRobotMessage] = useState<string | null>(null);
  const [robotEmotion, setRobotEmotion] = useState<RobotEmotion>("happy");
  const [robotSpeaking, setRobotSpeaking] = useState(false);
  const [robotIntent, setRobotIntent] = useState<RobotIntent>("roam");
  const [robotTarget, setRobotTarget] = useState<ScreenPoint | null>(null);
  const [robotReady, setRobotReady] = useState(false);
  const preferences = useAppPreferences();
  const t = useTranslate();
  const user = useUser();
  const isCompact = useSyncExternalStore(
    subscribeCompact,
    getCompactSnapshot,
    getCompactServerSnapshot
  );
  const speechTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const introTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const robotSpeechRef = useRef<HTMLParagraphElement>(null);

  // WebGL (Three.js) baru dimuat setelah interaksi pertama pengguna agar muatan awal tetap ringan.
  useEffect(() => {
    if (!preferences.robotEnabled || robotReady) return;
    const activate = () => setRobotReady(true);
    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "pointermove",
      "keydown",
      "wheel",
      "touchstart",
    ];
    for (const name of events) {
      window.addEventListener(name, activate, { once: true, passive: true });
    }
    return () => {
      for (const name of events) window.removeEventListener(name, activate);
    };
  }, [preferences.robotEnabled, robotReady]);

  useEffect(() => {
    if (!navOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);

  const clearIntro = useCallback(() => {
    introTimers.current.forEach(clearTimeout);
    introTimers.current = [];
  }, []);

  const announce = useCallback(
    (
      message: string,
      emotion: RobotEmotion = "happy",
      onEnd?: () => void
    ) => {
      if (speechTimer.current) clearTimeout(speechTimer.current);
      setRobotMessage(message);
      setRobotEmotion(emotion);
      setRobotSpeaking(true);
      speechTimer.current = setTimeout(() => {
        setRobotSpeaking(false);
        setRobotEmotion("neutral");
        setRobotMessage(null);
        onEnd?.();
      }, speechDuration(message));
    },
    []
  );

  const onRobotTap = useCallback(
    (target: RobotTapTarget) => {
      if (!getPreferences().robotReactions) return;
      clearIntro();
      const isBellyTap = target === "belly";
      const message = isBellyTap
        ? t("Heii, itu geli! Hahaha!")
        : t("Heii, itu nggak sopan tau... aku kesal nih!");
      setRobotTarget(null);
      setRobotIntent(isBellyTap ? "laugh" : "pout");
      announce(message, isBellyTap ? "happy" : "angry", () => {
        setRobotIntent("roam");
        setRobotTarget(null);
      });
    },
    [announce, clearIntro, t]
  );

  // Perkenalan Brexa saat halaman dibuka atau di-refresh.
  useEffect(() => {
    if (isCompact || !robotReady) return;
    const stored = getPreferences();
    if (!stored.robotEnabled || !stored.introEnabled) return;

    const helloAt = 900;
    const introAt = helloAt + speechDuration(GREETING_HELLO) + 420;
    const roamAt = introAt + speechDuration(GREETING_INTRO) + 420;
    const timers = introTimers.current;

    timers.push(
      setTimeout(() => {
        setRobotIntent("greeting");
        setRobotTarget(GREETING_ANCHOR);
        announce(t(GREETING_HELLO), "happy");
      }, helloAt)
    );
    timers.push(
      setTimeout(() => announce(t(GREETING_INTRO), "happy"), introAt)
    );
    timers.push(
      setTimeout(() => {
        setRobotIntent("roam");
        setRobotTarget(null);
      }, roamAt)
    );

    return () => {
      clearIntro();
    };
  }, [announce, clearIntro, t, isCompact, robotReady]);

  useEffect(
    () => () => {
      if (speechTimer.current) clearTimeout(speechTimer.current);
    },
    []
  );

  const finishExplanation = () => {
    setRobotIntent("roam");
    setRobotTarget(null);
  };

  const previewNavigation = (id: string | null, rect?: DOMRect) => {
    if (!id) {
      setRobotIntent("roam");
      setRobotTarget(null);
      return;
    }
    if (!getPreferences().robotHints) return;
    clearIntro();
    setRobotIntent("cursor");
    setRobotTarget(rect ? anchorNearRect(rect) : null);
    announce(t(HOVER_LINES[id] ?? "Bagian ini belum tersedia."), "thinking");
  };

  const navigate = (id: string) => {
    clearIntro();
    setNavOpen(false);
    router.push(`/${id}`);
    setRobotTarget(EXPLAIN_ANCHOR);
    setRobotIntent("explain");
    announce(t(DETAIL_LINES[id] ?? "Halaman ini belum dibuat."), "happy", finishExplanation);
  };

  const openSidebarFromVoice = () => {
    window.setTimeout(() => setNavOpen(true), 0);
  };

  const voiceSession = useVoiceSession({
    activeView: active,
    userId: user?.id ?? null,
    onNavigate: navigate,
    onOpenSidebar: openSidebarFromVoice,
  });

  const newChat = () => {
    clearIntro();
    setChatKey((key) => key + 1);
    setNavOpen(false);
    router.push("/chat");
    setRobotTarget(EXPLAIN_ANCHOR);
    setRobotIntent("explain");
    announce(t(DETAIL_LINES.newchat), "happy", finishExplanation);
  };

  const onComposerFocus = (rect: DOMRect) => {
    clearIntro();
    setRobotIntent("composer");
    setRobotTarget(anchorAboveComposer(rect));
    announce(t(COMPOSER_LINE), "thinking");
  };

  const showControlHint = (id: string, rect: DOMRect) => {
    const hint = CONTROL_HINTS[id];
    if (!hint) return;
    clearIntro();
    setRobotIntent("cursor");
    setRobotTarget(anchorNearRect(rect));
    announce(t(hint), "thinking");
  };

  const onRobotDrag = useCallback(
    (point: ScreenPoint | null) => {
      clearIntro();
      if (point) {
        setRobotIntent("drag");
        setRobotTarget(point);
      } else {
        setRobotIntent("roam");
        setRobotTarget(null);
      }
    },
    [clearIntro],
  );

  const resetAllPreferences = () => {
    resetPreferences();
  };

  const openAuth = () => {
    clearIntro();
    setNavOpen(false);
    setAuthOpen(true);
  };

  const handleSignOut = async () => {
    clearIntro();
    const error = await signOutCurrentUser();
    announce(
      t(error ?? "Kamu sudah keluar dari akun. Sampai jumpa lagi!"),
      error ? "sad" : "happy",
      finishExplanation
    );
  };

  const storedName = user?.user_metadata?.full_name;
  const greetingName =
    typeof storedName === "string" && storedName.trim().length > 0
      ? storedName.trim().split(/\s+/)[0]
      : undefined;
  const accountName =
    typeof storedName === "string" && storedName.trim().length > 0
      ? storedName.trim()
      : (user?.email?.split("@")[0] ?? t("Akun"));

  return (
    <div className="flex h-dvh overflow-hidden bg-[var(--app-bg)] text-[var(--app-text)]">
      <Sidebar
        active={active}
        onNavigate={navigate}
        onPreview={previewNavigation}
        onNewChat={newChat}
        onOpenVoiceChat={() => voiceSession.setOpen(true)}
        onCloseMobile={() => setNavOpen(false)}
        onAuth={openAuth}
        user={user ? { name: accountName, email: user.email ?? "" } : null}
        onSignOut={handleSignOut}
        mobileOpen={navOpen}
      />
      {navOpen ? (
        <button
          className="fixed inset-0 z-40 hidden cursor-pointer border-0 bg-black/60 p-0 max-[900px]:block"
          aria-label={t("Tutup navigasi")}
          onClick={() => setNavOpen(false)}
        />
      ) : null}
      <Workspace
        key={chatKey}
        active={active}
        greetingName={greetingName}
        onPromptLimitReached={openAuth}
        onSuggestSignIn={openAuth}
        onNavigate={navigate}
        onOpenNav={() => setNavOpen(true)}
        onHint={showControlHint}
        onComposerFocus={onComposerFocus}
        onComposerBlur={finishExplanation}
        onIntentEnd={finishExplanation}
        onResetPreferences={resetAllPreferences}
      />

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} />
      <VoiceChatDialog session={voiceSession} />
      <VoiceIndicator session={voiceSession} />

      {preferences.robotEnabled ? (
        <div className="pointer-events-none fixed inset-0 z-30">
          {robotReady ? (
          <RobotScene
            emotion={robotEmotion}
            speaking={robotSpeaking}
            intent={robotIntent}
            target={robotTarget}
            size={isCompact ? "small" : preferences.robotSize}
            motion={preferences.reduceMotion ? "calm" : preferences.robotMotion}
            onTap={onRobotTap}
            onDrag={onRobotDrag}
            speechRef={robotSpeechRef}
          />
          ) : null}
          {robotReady && robotMessage ? (
            <p
              ref={robotSpeechRef}
              key={robotMessage}
              className="pointer-events-none fixed z-[31] m-0 max-w-[min(340px,calc(100vw-24px))] -translate-y-full rounded-[14px_14px_14px_4px] border border-[var(--app-line-strong)] bg-[var(--app-speech-bg)] px-[14px] pt-[11px] pb-3 text-[13px] leading-[1.55] text-[var(--app-text-soft)] shadow-[var(--app-speech-shadow)] animate-in fade-in duration-150 motion-reduce:animate-none max-[640px]:max-h-[84px] max-[640px]:max-w-[min(190px,calc(100vw-20px))] max-[640px]:overflow-hidden max-[640px]:px-2 max-[640px]:py-1.5 max-[640px]:text-[10px] max-[640px]:leading-[1.35]"
              role="status"
              aria-live="polite"
            >
              <span className="mb-[3px] block text-[10.5px] font-semibold tracking-[0.08em] text-[var(--app-muted)] uppercase max-[640px]:text-[8px]">
                {ROBOT_NAME}
              </span>
              <span className="max-[640px]:overflow-hidden max-[640px]:break-words max-[640px]:[display:-webkit-box] max-[640px]:[-webkit-box-orient:vertical] max-[640px]:[-webkit-line-clamp:3]">
                {robotMessage}
              </span>
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
