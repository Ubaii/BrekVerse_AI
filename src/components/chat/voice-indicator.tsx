"use client";

import { Maximize2, Square } from "lucide-react";
import { useTranslate } from "../../lib/i18n";
import BrexaFace, { type BrexaFaceMode } from "./brexa-face";
import type { VoiceSession } from "./use-voice-session";

type VoiceIndicatorProps = {
  session: VoiceSession;
};

export default function VoiceIndicator({ session }: VoiceIndicatorProps) {
  const t = useTranslate();
  const { open, mode, sessionActive, messages, setOpen, stopSession } = session;

  if (open) return null;
  const visible = sessionActive || mode === "speaking" || mode === "thinking";
  if (!visible) return null;

  const lastAssistant = [...messages]
    .reverse()
    .find((message) => message.role === "assistant");
  const status =
    mode === "listening"
      ? "Brexa mendengarkan"
      : mode === "thinking"
        ? "Brexa berpikir"
        : mode === "speaking"
          ? "Brexa berbicara"
          : "Sesi suara aktif";
  const faceMode: BrexaFaceMode = mode;

  return (
    <div
      className="pointer-events-auto fixed right-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-40 w-[min(340px,calc(100vw-24px))] rounded-2xl border border-[var(--app-line-strong)] bg-[var(--app-elevated)] p-3 text-[var(--app-text)] shadow-[0_18px_50px_rgba(0,0,0,0.45)] max-[640px]:right-3"
      role="region"
      aria-label={t("Sesi suara Brexa")}
    >
      <div className="flex items-start gap-3">
        <div className="size-11 shrink-0 overflow-hidden rounded-xl border border-[var(--app-line-strong)] bg-[#070d13]">
          <BrexaFace mode={faceMode} compact />
        </div>
        <div className="min-w-0 flex-1">
          <p
            className="m-0 flex items-center gap-2 text-[12px] font-semibold text-[var(--app-text-strong)]"
            role="status"
            aria-live="polite"
          >
            <span
              className={`size-1.5 shrink-0 rounded-full ${
                mode === "listening"
                  ? "animate-pulse bg-emerald-400"
                  : mode === "speaking"
                    ? "bg-cyan-300"
                    : mode === "thinking"
                      ? "animate-pulse bg-amber-300"
                      : "bg-cyan-300"
              }`}
              aria-hidden="true"
            />
            {t(status)}
          </p>
          <p className="m-0 mt-1 line-clamp-2 text-[11.5px] leading-[1.45] text-[var(--app-muted)]">
            {lastAssistant
              ? lastAssistant.content
              : t("Katakan “Buka tugas” atau tanyakan deadline terdekat.")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t("Buka jendela obrolan suara")}
            title={t("Buka jendela")}
            className="grid size-8 cursor-pointer place-items-center rounded-lg border border-[var(--app-line)] text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
          >
            <Maximize2 size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={stopSession}
            aria-label={t("Akhiri sesi suara")}
            title={t("Akhiri sesi suara")}
            className="grid size-8 cursor-pointer place-items-center rounded-lg border border-[var(--app-line)] text-rose-300 transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
          >
            <Square size={12} fill="currentColor" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
