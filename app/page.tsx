"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Sidebar from "../components/sidebar";
import Workspace from "../components/workspace";
import RobotScene from "../components/chat/robot-scene";
import type {
  RobotEmotion,
  RobotIntent,
  RobotTapTarget,
  ScreenPoint,
} from "../components/chat/robot-scene";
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
  resetPreferences,
  useAppPreferences,
} from "../lib/preferences";
import styles from "./page.module.css";

const speechDuration = (message: string) =>
  Math.min(14000, Math.max(3200, message.length * 34));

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
  const [active, setActive] = useState("chat");
  const [navOpen, setNavOpen] = useState(false);
  const [chatKey, setChatKey] = useState(0);
  const [robotMessage, setRobotMessage] = useState<string | null>(null);
  const [robotEmotion, setRobotEmotion] = useState<RobotEmotion>("happy");
  const [robotSpeaking, setRobotSpeaking] = useState(false);
  const [robotIntent, setRobotIntent] = useState<RobotIntent>("greeting");
  const [robotTarget, setRobotTarget] = useState<ScreenPoint | null>(
    GREETING_ANCHOR
  );
  const preferences = useAppPreferences();
  const speechTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const introTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const robotSpeechRef = useRef<HTMLParagraphElement>(null);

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
      clearIntro();
      const isBellyTap = target === "belly";
      const message = isBellyTap
        ? "Heii, itu geli! Hahaha!"
        : "Heii, itu nggak sopan tau... aku kesal nih!";
      setRobotTarget(null);
      setRobotIntent(isBellyTap ? "laugh" : "pout");
      announce(message, isBellyTap ? "happy" : "angry", () => {
        setRobotIntent("roam");
        setRobotTarget(null);
      });
    },
    [announce, clearIntro]
  );

  // Perkenalan Brexa saat halaman dibuka atau di-refresh.
  useEffect(() => {
    const helloAt = 900;
    const introAt = helloAt + speechDuration(GREETING_HELLO) + 420;
    const roamAt = introAt + speechDuration(GREETING_INTRO) + 420;
    const timers = introTimers.current;

    timers.push(setTimeout(() => announce(GREETING_HELLO, "happy"), helloAt));
    timers.push(setTimeout(() => announce(GREETING_INTRO, "happy"), introAt));
    timers.push(
      setTimeout(() => {
        setRobotIntent("roam");
        setRobotTarget(null);
      }, roamAt)
    );

    return () => {
      clearIntro();
    };
  }, [announce, clearIntro]);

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
    clearIntro();
    setRobotIntent("cursor");
    setRobotTarget(rect ? anchorNearRect(rect) : null);
    announce(HOVER_LINES[id] ?? "Bagian ini belum tersedia.", "thinking");
  };

  const navigate = (id: string) => {
    clearIntro();
    setActive(id);
    setNavOpen(false);
    setRobotTarget(EXPLAIN_ANCHOR);
    setRobotIntent("explain");
    announce(DETAIL_LINES[id] ?? "Halaman ini belum dibuat.", "happy", finishExplanation);
  };

  const newChat = () => {
    clearIntro();
    setActive("chat");
    setChatKey((key) => key + 1);
    setNavOpen(false);
    setRobotTarget(EXPLAIN_ANCHOR);
    setRobotIntent("explain");
    announce(DETAIL_LINES.newchat, "happy", finishExplanation);
  };

  const onComposerFocus = (rect: DOMRect) => {
    clearIntro();
    setRobotIntent("composer");
    setRobotTarget(anchorAboveComposer(rect));
    announce(COMPOSER_LINE, "thinking");
  };

  const showControlHint = (id: string, rect: DOMRect) => {
    const hint = CONTROL_HINTS[id];
    if (!hint) return;
    clearIntro();
    setRobotIntent("cursor");
    setRobotTarget(anchorNearRect(rect));
    announce(hint, "thinking");
  };

  const resetAllPreferences = () => {
    resetPreferences();
  };

  return (
    <div className={styles.shell}>
      <Sidebar
        active={active}
        onNavigate={navigate}
        onPreview={previewNavigation}
        onNewChat={newChat}
        mobileOpen={navOpen}
      />
      {navOpen ? (
        <button
          className={styles.backdrop}
          aria-label="Tutup navigasi"
          onClick={() => setNavOpen(false)}
        />
      ) : null}
      <Workspace
        key={chatKey}
        active={active}
        onOpenNav={() => setNavOpen(true)}
        onHint={showControlHint}
        onComposerFocus={onComposerFocus}
        onComposerBlur={finishExplanation}
        onIntentEnd={finishExplanation}
        onResetPreferences={resetAllPreferences}
      />

      {preferences.robotEnabled ? (
        <div className={styles.robotLayer}>
          <RobotScene
            emotion={robotEmotion}
            speaking={robotSpeaking}
            intent={robotIntent}
            target={robotTarget}
            size={preferences.robotSize}
            motion={preferences.reduceMotion ? "calm" : preferences.robotMotion}
            onTap={onRobotTap}
            speechRef={robotSpeechRef}
          />
          {robotMessage ? (
            <p
              ref={robotSpeechRef}
              key={robotMessage}
              className={styles.robotSpeech}
              role="status"
              aria-live="polite"
            >
              <span className={styles.robotName}>{ROBOT_NAME}</span>
              {robotMessage}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
