"use client";

import { AudioLines, Mic, X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { useTranslate } from "../../lib/i18n";

type VoiceChatDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function VoiceChatDialog({
  open,
  onOpenChange,
}: VoiceChatDialogProps) {
  const t = useTranslate();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-[min(420px,calc(100%-24px))] gap-0 rounded-[24px] border border-[var(--app-line-strong)] bg-[var(--app-surface)] p-5 text-[var(--app-text)] sm:p-6"
      >
        <DialogHeader className="items-center gap-2 text-center">
          <DialogTitle className="text-lg font-semibold tracking-[-0.02em] text-[var(--app-text-strong)]">
            {t("Ngobrol bersama Brexa")}
          </DialogTitle>
          <DialogDescription className="max-w-[34ch] text-[13px] leading-relaxed text-[var(--app-muted)]">
            {t(
              "Chat teks terhubung ke OpenRouter. Mode suara belum aktif dan rekamannya tetap lokal.",
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center py-7">
          <div
            className="relative mb-5 grid size-36 place-items-center motion-safe:animate-[brexa-float_3s_ease-in-out_infinite] motion-reduce:animate-none"
            role="img"
            aria-label={t("Orb Brexa, pratinjau mode suara")}
          >
            <span className="absolute inset-2 rounded-full border border-blue-300/15 motion-safe:animate-pulse motion-reduce:animate-none" />
            <span className="absolute inset-5 rounded-full border border-blue-300/10" />
            <span className="relative size-[76px] rounded-full border border-white/15 bg-[radial-gradient(circle_at_35%_28%,#dceaff_0%,#76a8ff_14%,#315d9f_42%,#172237_72%,#0d1119_100%)] shadow-[0_0_34px_rgba(87,145,255,0.22),inset_-8px_-10px_20px_rgba(0,0,0,0.42)] motion-safe:animate-pulse motion-reduce:animate-none" />
          </div>

          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--app-line)] px-2.5 py-1 text-[11px] text-[var(--app-muted)]"
            role="status"
          >
            <AudioLines size={13} aria-hidden="true" />
            {t("Belum terhubung")}
          </span>
        </div>

        <DialogFooter className="mx-0 mb-0 flex-row justify-center gap-2 rounded-none border-0 bg-transparent p-0">
          <button
            type="button"
            disabled
            className="inline-flex h-10 cursor-not-allowed items-center gap-2 rounded-full bg-[var(--app-active)] px-4 text-[13px] text-[var(--app-muted)] opacity-70"
            aria-label={t("Mikrofon belum tersedia")}
            title={t("Mikrofon belum tersedia")}
          >
            <Mic size={16} aria-hidden="true" />
            {t("Mikrofon belum tersedia")}
          </button>
          <DialogClose
            render={
              <button
                type="button"
                className="grid size-10 cursor-pointer place-items-center rounded-full border border-[var(--app-line-strong)] text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
                aria-label={t("Tutup")}
                title={t("Tutup")}
              />
            }
          >
            <X size={16} aria-hidden="true" />
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
