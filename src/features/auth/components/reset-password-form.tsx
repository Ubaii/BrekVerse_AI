"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updatePassword } from "@/features/auth/services/auth.service";
import AuthHeader from "@/features/auth/components/auth-header";
import type { AuthFieldErrors } from "@/features/auth/types/auth.types";
import { mapAuthError } from "@/features/auth/utils/auth-helpers";
import { validateNewPassword } from "@/features/auth/schemas/auth.schema";
import { supabaseConfigured } from "@/lib/supabase/client";
import { useTranslate } from "@/lib/i18n";

const fieldClass =
  "h-10 rounded-lg border-[var(--app-line-strong)] bg-[var(--app-surface)] px-3 text-[13.5px] text-[var(--app-text)] placeholder:text-[var(--app-muted)] focus-visible:border-[var(--app-ring)] focus-visible:ring-0";

export default function ResetPasswordForm() {
  const t = useTranslate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<AuthFieldErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [completed, setCompleted] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const next = validateNewPassword(password, confirm);
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setNotice(null);
      return;
    }

    if (!supabaseConfigured) {
      setNotice(
        "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di .env.local lalu jalankan ulang aplikasi.",
      );
      return;
    }

    setPending(true);
    setNotice(null);
    try {
      const { error } = await updatePassword(password);
      if (error) {
        setNotice(mapAuthError(error));
        return;
      }
      setCompleted(true);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? mapAuthError(error)
          : "Tidak bisa menghubungi server. Periksa koneksi internetmu lalu coba lagi.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center bg-[var(--app-bg)] px-5 py-12 text-[var(--app-text)]">
      <Link
        href="/auth/sign-in"
        className="absolute top-5 left-5 text-[13px] text-[var(--app-muted)] transition-colors hover:text-[var(--app-text)]"
      >
        {t("Kembali ke masuk")}
      </Link>

      <div className="w-full max-w-[360px]">
        <AuthHeader />
        {completed ? (
          <div className="mt-1">
            <span className="mt-4 grid size-9 place-items-center rounded-full bg-[var(--app-hover)] text-[var(--app-text-soft)]">
              <Check size={17} strokeWidth={2} aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-[22px] leading-tight font-semibold tracking-[-0.01em]">
              {t("Kata sandi berhasil diubah")}
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
              {t("Sekarang kamu bisa masuk dengan kata sandi baru.")}
            </p>
            <Link
              href="/auth/sign-in"
              className="mt-6 flex h-10 w-full items-center justify-center rounded-lg bg-[var(--app-contrast)] text-[13.5px] font-medium text-[var(--app-contrast-text)] hover:opacity-90"
            >
              {t("Masuk")}
            </Link>
          </div>
        ) : (
          <>
            <h1 className="mt-5 text-[22px] leading-tight font-semibold tracking-[-0.01em]">
              {t("Buat kata sandi baru")}
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
              {t("Gunakan kata sandi baru untuk akunmu.")}
            </p>

            {!supabaseConfigured ? (
              <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12px] leading-relaxed text-amber-700 dark:text-amber-300">
                {t(
                  "Supabase belum dikonfigurasi di lingkungan ini. Isi kredensial di .env.local untuk mengaktifkan autentikasi.",
                )}
              </p>
            ) : null}

            <form onSubmit={submit} noValidate className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="reset-password"
                  className="text-[13px] text-[var(--app-text-soft)]"
                >
                  {t("Kata sandi baru")}
                </Label>
                <Input
                  id="reset-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  maxLength={72}
                  disabled={pending}
                  className={fieldClass}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={errors.password ? true : undefined}
                  aria-describedby={
                    errors.password ? "reset-password-error" : undefined
                  }
                />
                {errors.password ? (
                  <p
                    id="reset-password-error"
                    className="text-[12px] text-red-500 dark:text-red-400"
                  >
                    {t(errors.password)}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="reset-password-confirm"
                  className="text-[13px] text-[var(--app-text-soft)]"
                >
                  {t("Ulangi kata sandi")}
                </Label>
                <Input
                  id="reset-password-confirm"
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  maxLength={72}
                  disabled={pending}
                  className={fieldClass}
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  aria-invalid={errors.confirm ? true : undefined}
                  aria-describedby={
                    errors.confirm ? "reset-password-confirm-error" : undefined
                  }
                />
                {errors.confirm ? (
                  <p
                    id="reset-password-confirm-error"
                    className="text-[12px] text-red-500 dark:text-red-400"
                  >
                    {t(errors.confirm)}
                  </p>
                ) : null}
              </div>

              <Button
                type="submit"
                disabled={pending}
                aria-busy={pending}
                className="mt-1 h-10 w-full rounded-lg bg-[var(--app-contrast)] text-[13.5px] font-medium text-[var(--app-contrast-text)] hover:opacity-90 disabled:opacity-60"
              >
                {pending ? t("Memproses...") : t("Simpan kata sandi")}
              </Button>
            </form>

            {notice ? (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-hover)] px-3 py-2 text-[12.5px] leading-relaxed text-[var(--app-text-soft)]"
              >
                {t(notice)}
              </p>
            ) : null}

            <p className="mt-5 text-center text-[13px] text-[var(--app-muted)]">
              {t("Tautan atur ulang hanya dapat digunakan dengan sesi yang valid.")}
            </p>
          </>
        )}
      </div>
    </main>
  );
}
