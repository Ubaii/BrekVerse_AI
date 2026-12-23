"use client";

import type { FormEvent, KeyboardEvent, RefObject } from "react";
import {
  ArrowUpIcon,
  LoaderCircle,
  Mic,
  PlusIcon,
  Sparkles,
  Square,
} from "lucide-react";
import { cn } from "cn";
import { Textarea } from "./textarea";
import { useTranslate } from "../../lib/i18n";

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
  onComposerFocus: (rect: DOMRect) => void;
  onComposerBlur: () => void;
  onHint: (id: string, rect: DOMRect) => void;
  onHintEnd: () => void;
};

const toolButtonClass =
  "inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-transparent px-2.5 text-[12px] font-medium text-[var(--app-text-soft)] transition-colors hover:enabled:bg-[var(--app-hover)] hover:enabled:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-50 max-[640px]:h-11";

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
  onComposerFocus,
  onComposerBlur,
  onHint,
  onHintEnd,
}: VercelV0ChatProps) {
  const t = useTranslate();
  const voiceLabel = t(
    recordingStarting
      ? "Menyiapkan mikrofon"
      : isRecording
        ? "Stop rekam"
        : "Rekam suara",
  );
  const submitDisabled = Boolean(isSending) || (!value.trim() && !canSubmit);
  const ready = Boolean(value.trim()) || canSubmit;

  return (
    <div className="mx-auto w-full max-w-[var(--chat-max-width)]">
      <form className="mo-composer p-2" onSubmit={onSubmit}>
        <label htmlFor="chat-composer" className="sr-only">
          {t("Pesan untuk Brexa")}
        </label>
        <div className="flex items-end gap-1">
          <span
            className="grid h-11 w-9 shrink-0 place-items-center text-[var(--app-accent)]"
            aria-hidden="true"
          >
          </span>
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
            className="max-h-44 min-h-[44px] min-w-0 w-full flex-1 resize-none border-0 bg-transparent px-1 py-2.5 font-sans text-[length:var(--chat-font-size)] leading-[1.6] text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)] focus-visible:border-transparent focus-visible:ring-0 focus-visible:ring-offset-0 dark:bg-transparent"
            style={{ overflow: "hidden" }}
          />
          <button
            type="submit"
            className="mo-send grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-[var(--app-accent)] text-[var(--app-accent-text)] hover:enabled:bg-[var(--app-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-not-allowed disabled:bg-[var(--app-hover)] disabled:text-[var(--app-muted)] max-[640px]:size-11"
            aria-label={t(isSending ? "Mengirim pesan" : "Kirim pesan")}
            title={t(isSending ? "Mengirim pesan" : "Kirim pesan")}
            data-ready={ready && !isSending ? "true" : "false"}
            disabled={submitDisabled}
          >
            {isSending ? (
              <LoaderCircle
                size={17}
                className="animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <ArrowUpIcon size={17} aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-1 border-t border-[var(--app-line)] px-1 pt-2">
          <button
            type="button"
            className={toolButtonClass}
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
            <PlusIcon size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>{t("Lampirkan")}</span>
          </button>

          <button
            type="button"
            className={cn(
              toolButtonClass,
              isRecording &&
                "bg-[var(--app-accent-soft)] text-[var(--app-text-strong)] hover:enabled:bg-[var(--app-accent-soft)]",
            )}
            aria-label={voiceLabel}
            title={voiceLabel}
            aria-pressed={isRecording}
            disabled={recordingStarting}
            onClick={onVoiceNote}
          >
            {isRecording ? (
              <Square size={12} fill="currentColor" aria-hidden="true" />
            ) : (
              <Mic size={15} strokeWidth={1.8} aria-hidden="true" />
            )}
            <span>{voiceLabel}</span>
            {isRecording ? (
              <span
                className="size-1.5 rounded-full bg-[var(--app-accent)] animate-pulse motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : null}
          </button>

          <span className="min-w-4 flex-1" aria-hidden="true" />

          <span className="hidden px-1 text-[11px] leading-[1.4] text-[var(--app-muted)] sm:inline">
            {t(enterToSend ? "Enter mengirim" : "Ctrl + Enter mengirim")}
          </span>
        </div>
      </form>
    </div>
  );
}
