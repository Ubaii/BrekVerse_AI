"use client";

import {
  CopyIcon,
  RefreshCcwIcon,
  ShareIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { useTranslate } from "../../lib/i18n";

type AiActionsProps = {
  content: string;
  onRetry?: () => void;
  onLike?: () => void;
  onDislike?: () => void;
  onShare?: () => void;
};

const actionClass =
  "grid size-9 cursor-pointer place-items-center rounded-[9px] border border-transparent text-[var(--app-muted)] transition-colors hover:border-[var(--app-line)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] max-[640px]:size-11";

function ActionButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  const t = useTranslate();

  return (
    <button
      type="button"
      aria-label={t(label)}
      title={t(label)}
      onClick={onClick}
      className={actionClass}
    >
      <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
    </button>
  );
}

export function AiActions({
  content,
  onRetry,
  onLike,
  onDislike,
  onShare,
}: AiActionsProps) {
  const t = useTranslate();
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle",
  );

  const copyContent = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  };

  return (
    <div
      data-slot="ai-actions"
      role="group"
      aria-label={t("Tindakan respons AI")}
      className="mt-1.5 flex flex-wrap items-center gap-1 font-sans"
    >
      {onRetry ? (
        <ActionButton
          icon={RefreshCcwIcon}
          label="Coba lagi"
          onClick={onRetry}
        />
      ) : null}
      {onLike ? (
        <ActionButton icon={ThumbsUpIcon} label="Suka" onClick={onLike} />
      ) : null}
      {onDislike ? (
        <ActionButton
          icon={ThumbsDownIcon}
          label="Tidak suka"
          onClick={onDislike}
        />
      ) : null}
      {content.trim() ? (
        <ActionButton
          icon={CopyIcon}
          label="Salin respons"
          onClick={copyContent}
        />
      ) : null}
      {onShare ? (
        <ActionButton icon={ShareIcon} label="Bagikan" onClick={onShare} />
      ) : null}
      {copyState === "copied" ? (
        <span className="px-1 text-[10.5px] text-[var(--app-muted)]" role="status">
          {t("Respons disalin")}
        </span>
      ) : copyState === "error" ? (
        <span className="px-1 text-[10.5px] text-[var(--app-muted)]" role="alert">
          {t("Respons tidak dapat disalin.")}
        </span>
      ) : null}
    </div>
  );
}
