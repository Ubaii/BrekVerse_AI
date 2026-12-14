"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import AuthForm from "./auth-form";
import BrandMark from "../../../components/brand-mark";
import { useTranslate } from "../../../lib/i18n";

type AuthDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function AuthDialog({ open, onOpenChange }: AuthDialogProps) {
  const t = useTranslate();
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-[70] bg-black/35 backdrop-blur-[10px] animate-in fade-in-0 duration-150 motion-reduce:animate-none" />
        <DialogPrimitive.Popup
          aria-label={t("Masuk atau daftar BrekVerse AI")}
          className="fixed top-1/2 left-1/2 z-[71] max-h-[calc(100dvh-24px)] w-[min(420px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-2xl border border-[var(--app-line-strong)] bg-[var(--app-surface)] p-4 pb-5 text-[var(--app-text)] shadow-[0_30px_80px_rgba(0,0,0,0.35),0_2px_10px_rgba(0,0,0,0.12)] outline-none animate-in fade-in-0 zoom-in-95 duration-150 motion-reduce:animate-none sm:max-h-[calc(100dvh-40px)] sm:w-[min(400px,calc(100vw-32px))] sm:rounded-[18px] sm:p-[18px_22px_22px] [&_h2]:mt-3.5"
        >
          <div className="flex items-center gap-[9px]">
            <span className="grid size-[30px] flex-none place-items-center rounded-[9px] bg-[var(--app-contrast)] text-[var(--app-contrast-text)]">
              <BrandMark className="size-[17px]" />
            </span>
            <span className="text-[12.5px] font-semibold tracking-[-0.01em] text-[var(--app-text-soft)]">
              BrekVerse AI
            </span>
            <DialogPrimitive.Close
              className="ml-auto grid size-[30px] place-items-center rounded-lg bg-transparent text-[var(--app-muted)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
              aria-label={t("Tutup")}
            >
              <X size={17} strokeWidth={1.8} aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>
          <AuthForm
            idPrefix="auth-dialog"
            onAuthenticated={() => onOpenChange(false)}
          />
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
