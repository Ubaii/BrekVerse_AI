import Link from "next/link";
import AuthHeader from "@/features/auth/components/auth-header";

export default function VerifyEmailPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[var(--app-bg)] px-5 py-12 text-[var(--app-text)]">
      <div className="w-full max-w-[360px]">
        <AuthHeader />
        <h1 className="mt-5 text-[22px] leading-tight font-semibold tracking-[-0.01em]">
          Email terverifikasi
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
          Email kamu berhasil dikonfirmasi. Sekarang kamu bisa masuk ke akun.
        </p>
        <Link
          href="/auth/sign-in"
          className="mt-6 flex h-10 w-full items-center justify-center rounded-lg bg-[var(--app-contrast)] text-[13.5px] font-medium text-[var(--app-contrast-text)] hover:opacity-90"
        >
          Masuk
        </Link>
      </div>
    </main>
  );
}
