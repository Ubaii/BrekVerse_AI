"use client";

import type { FormEvent, KeyboardEvent, RefObject } from "react";
import {
  AudioLines,
  ArrowUpIcon,
  Mic,
  PlusIcon,
  Square,
} from "lucide-react";
import { cn } from "cn";
import { Textarea } from "./textarea";
import { useTranslate } from "../../lib/i18n";
import MagicRings from "../MagicRings";

type VercelV0ChatProps = {
  value: string;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  canSubmit?: boolean;
  canAttach: boolean;
  isSending?: boolean;
  enterToSend: boolean;
  isRecording: boolean;
  recordingStarting: boolean;
  onValueChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onAttach: () => void;
  onVoiceNote: () => void;
  onOpenVoiceChat: () => void;
  onComposerFocus: (rect: DOMRect) => void;
  onComposerBlur: () => void;
  onHint: (id: string, rect: DOMRect) => void;
  onHintEnd: () => void;
};

export function VercelV0Chat({
  value,
  textareaRef,
  canSubmit = false,
  canAttach,
  isSending = false,
  enterToSend,
  isRecording,
  recordingStarting,
  onValueChange,
  onSubmit,
  onKeyDown,
  onAttach,
  onVoiceNote,
  onOpenVoiceChat,
  onComposerFocus,
  onComposerBlur,
  onHint,
  onHintEnd,
}: VercelV0ChatProps) {
  const t = useTranslate();

  const actionClass =
    "grid size-9 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[var(--app-text-soft)] transition-colors hover:enabled:bg-[var(--app-active)] hover:enabled:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-50 max-[640px]:size-11";

  return (
    <div className="mx-auto w-full max-w-[var(--chat-max-width)]">
      <form
        className="flex w-full items-center gap-2 rounded-full border border-[var(--app-line-strong)] bg-[var(--app-hover)] px-2.5 py-2 transition-colors focus-within:border-[var(--app-ring)] motion-reduce:transition-none"
        onSubmit={onSubmit}
      >
        <button
          type="button"
          className={actionClass}
          aria-label={t("Lampirkan file")}
          title={t("Lampirkan file")}
          disabled={!canAttach}
          onClick={onAttach}
          onMouseEnter={(event) =>
            onHint("attach", event.currentTarget.getBoundingClientRect())
          }
          onMouseLeave={onHintEnd}
          onFocus={(event) =>
            onHint("attach", event.currentTarget.getBoundingClientRect())
          }
          onBlur={onHintEnd}
        >
          <PlusIcon size={20} strokeWidth={1.7} aria-hidden="true" />
        </button>
        <Textarea
          id="chat-composer"
          name="message"
          ref={textareaRef}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={onKeyDown}
          onFocus={(event) =>
            onComposerFocus(event.currentTarget.getBoundingClientRect())
          }
          onBlur={onComposerBlur}
          placeholder={t("Tanya Brexa")}
          rows={1}
          enterKeyHint={enterToSend ? "send" : "enter"}
          aria-label={t("Tanya Brexa")}
          className="max-h-40 min-h-10 min-w-0 flex-1 resize-none border-0 bg-transparent px-0 py-2 text-[length:var(--chat-font-size)] leading-[1.5] text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)] focus-visible:ring-0 focus-visible:ring-offset-0 dark:bg-transparent"
          style={{ overflow: "hidden" }}
        />

<div className="relative grid size-9 shrink-0 place-items-center">
  {isRecording && (
    <div className="pointer-events-none absolute inset-[-12px]">
      <MagicRings
        color="#a855f7"
        colorTwo="#6366f1"
        ringCount={3}
        speed={0.5}
        lineThickness={1}
        baseRadius={0.25}
        opacity={0.8}
        followMouse={false}
        clickBurst={false}
      />
    </div>
  )}

  <button
    type="button"
    className={cn(
      actionClass,
      isRecording && "text-red-400 hover:enabled:text-red-300",
    )}
    aria-label={t(isRecording ? "Hentikan rekaman" : "Rekam voice note")}
    title={t(isRecording ? "Hentikan rekaman" : "Rekam voice note")}
    aria-pressed={isRecording}
    disabled={recordingStarting}
    onClick={onVoiceNote}
  >
    {isRecording ? (
      <Square size={14} fill="currentColor" aria-hidden="true" />
    ) : (
      <Mic size={17} strokeWidth={1.7} aria-hidden="true" />
    )}
  </button>
</div>
        <button
          type="button"
          className="hidden size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-[var(--app-line-strong)] text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-active)] hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] min-[1101px]:grid"
          aria-label={t("Mulai obrolan suara")}
          title={t("Mulai obrolan suara")}
          onClick={onOpenVoiceChat}
        >
          <AudioLines size={17} aria-hidden="true" />
        </button>
        <button
          type="submit"
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full border-0 bg-[#1d4ed8] text-white transition-colors hover:enabled:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-50 max-[1100px]:size-11",
            enterToSend ? "max-[1100px]:grid min-[1101px]:hidden" : "grid",
          )}
          aria-label={t(isSending ? "Mengirim pesan" : "Kirim pesan")}
          disabled={Boolean(isSending) || (!value.trim() && !canSubmit)}
        >
          <ArrowUpIcon size={17} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
