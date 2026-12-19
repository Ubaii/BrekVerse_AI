"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BrandMark from "@/components/brand-mark";
import { useTranslate } from "@/lib/i18n";
import ResetPasswordForm from "../_components/reset-password-form";

export default function ResetPasswordPage() {
  const t = useTranslate();

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center bg-[var(--app-bg)] px-5 py-12 text-[var(--app-text)]">
      <Link
        href="/"
        className="absolute top-5 left-5 inline-flex items-center gap-2 text-[13px] text-[var(--app-muted)] transition-colors hover:text-[var(--app-text)]"
      >
        <ArrowLeft size={15} strokeWidth={1.7} />
        {t("Kembali ke aplikasi")}
      </Link>

      <div className="w-full max-w-[360px]">
        <span className="grid size-9 place-items-center rounded-[10px] bg-[var(--app-contrast)] text-[var(--app-contrast-text)]">
          <BrandMark className="size-5" />
        </span>
        <ResetPasswordForm />
      </div>
    </main>
  );
}
