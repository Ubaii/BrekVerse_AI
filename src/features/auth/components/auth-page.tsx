"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import AuthForm from "@/features/auth/components/auth-form";
import AuthHeader from "@/features/auth/components/auth-header";
import type { AuthMode } from "@/features/auth/types/auth.types";
import { useTranslate } from "@/lib/i18n";

type AuthPageProps = {
  initialMode?: AuthMode;
  initialNotice?: string | null;
  redirectTo?: string;
};

function safeRedirectTarget(target?: string): string {
  if (!target || !target.startsWith("/") || target.startsWith("//")) {
    return "/";
  }
  return target;
}

export default function AuthPage({
  initialMode = "masuk",
  initialNotice,
  redirectTo,
}: AuthPageProps) {
  const router = useRouter();
  const t = useTranslate();
  const destination = safeRedirectTarget(redirectTo);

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
        <AuthHeader />
        <AuthForm
          as="h1"
          initialMode={initialMode}
          initialNotice={initialNotice}
          redirectTo={destination}
          routeLinks
          onAuthenticated={() => {
            router.push(destination);
            router.refresh();
          }}
        />
      </div>
    </main>
  );
}
