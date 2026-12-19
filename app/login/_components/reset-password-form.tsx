"use client";

import Link from "next/link";
import { ArrowLeft, Check, Lock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mapAuthError } from "../_lib/auth";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";
import { useTranslate } from "@/lib/i18n";

type FieldErrors = Partial<Record<"password" | "confirm", string>>;

const fieldClass =
  "h-10 rounded-lg border-[var(--app-line-strong)] bg-[var(--app-surface)] px-3 text-[13.5px] text-[var(--app-text)] placeholder:text-[var(--app-muted)] focus-visible:border-[var(--app-ring)] focus-visible:ring-0";

export default function ResetPasswordForm() {
  const t = useTranslate();
  const [ready, setReady] = useState(!supabaseConfigured);
  const [hasSession, setHasSession] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setHasSession(Boolean(data.session));
        setReady(true);
      })
      .catch(() => {
        if (!active) return;
        setHasSession(false);
        setReady(true);
      });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setHasSession(Boolean(session));
        setReady(true);
      } else if (event === "SIGNED_OUT") {
        setHasSession(false);
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (password.length < 8) {
      next.password = "Kata sandi minimal 8 karakter.";
    } else if (password.length > 72) {
      next.password = "Kata sandi maksimal 72 karakter.";
    }
    if (confirm !== password) {
      next.confirm = "Ulangi kata sandi dengan benar.";
    }
    return next;
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setNotice(null);
      return;
    }

    const supabase = getSupabase();
    if (!supabase) {
      setNotice(
        "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY lalu jalankan ulang aplikasi.",
      );
      return;
    }

    setPending(true);
    setNotice(null);

    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setNotice(mapAuthError(error));
        return;
      }
      setCompleted(true);
    } catch {
      setNotice(
        "Tidak bisa menghubungi server. Periksa koneksi internetmu lalu coba lagi.",
      );
    } finally {
      setPending(false);
    }
  };

  if (completed) {
    return (
      <div className="mt-1">
        <span className="mt-4 grid size-9 place-items-center rounded-full bg-[var(--app-hover)] text-[var(--app-text-soft)]">
          <Check size={17} strokeWidth={2} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-[22px] leading-tight font-semibold tracking-[-0.01em]">
          {t("Kata sandi diperbarui")}
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
          {t(
            "Kata sandi barumu sudah aktif. Kamu bisa langsung melanjutkan ke aplikasi.",
          )}
        </p>
        <Link
          href="/chat"
          className="mt-6 inline-flex h-10 w-full items-center justify-center rounded-lg bg-[var(--app-contrast)] text-[13.5px] font-medium text-[var(--app-contrast-text)] transition-opacity hover:opacity-90"
        >
          {t("Lanjut ke aplikasi")}
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="mt-5 text-[22px] leading-tight font-semibold tracking-[-0.01em]">
        {t("Buat kata sandi baru")}
      </h1>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
        {t("Masukkan kata sandi baru untuk akun BrekVerse AI milikmu.")}
      </p>

      {!supabaseConfigured ? (
        <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12px] leading-relaxed text-amber-700 dark:text-amber-300">
          {t(
            "Supabase belum dikonfigurasi di lingkungan ini. Isi kredensial di .env.local untuk mengaktifkan autentikasi.",
          )}
        </p>
      ) : null}

      {!ready ? (
        <p className="mt-6 text-[13px] text-[var(--app-muted)]" role="status">
          {t("Memeriksa tautan atur ulang...")}
        </p>
      ) : !hasSession ? (
        <div className="mt-6 space-y-4">
          <p className="rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-hover)] px-3 py-2.5 text-[12.5px] leading-relaxed text-[var(--app-text-soft)]">
            {t(
              "Tautan atur ulang tidak valid atau sudah kedaluwarsa. Minta tautan baru dari halaman masuk.",
            )}
          </p>
          <Link
            href="/login"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--app-contrast)] text-[13.5px] font-medium text-[var(--app-contrast-text)] transition-opacity hover:opacity-90"
          >
            <ArrowLeft size={15} strokeWidth={1.8} aria-hidden="true" />
            {t("Kembali ke masuk")}
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <Label
                htmlFor="reset-password"
                className="text-[13px] text-[var(--app-text-soft)]"
              >
                {t("Kata sandi baru")}
              </Label>
              <button
                type="button"
                className="text-[11.5px] font-medium text-[var(--app-muted)] underline underline-offset-4 hover:text-[var(--app-text)]"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? t("Sembunyikan") : t("Tampilkan")}
              </button>
            </div>
            <Input
              id="reset-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              maxLength={72}
              disabled={pending}
              className={fieldClass}
              placeholder={t("Minimal 8 karakter")}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={
                errors.password ? "reset-password-error" : "reset-password-hint"
              }
            />
            {errors.password ? (
              <p
                id="reset-password-error"
                className="text-[12px] text-red-500 dark:text-red-400"
              >
                {t(errors.password)}
              </p>
            ) : (
              <p
                id="reset-password-hint"
                className="text-[11.5px] leading-relaxed text-[var(--app-muted)]"
              >
                {t(
                  "Minimal 8 karakter. Gunakan kombinasi huruf, angka, dan simbol.",
                )}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="reset-confirm"
              className="text-[13px] text-[var(--app-text-soft)]"
            >
              {t("Ulangi kata sandi baru")}
            </Label>
            <Input
              id="reset-confirm"
              name="confirm"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              maxLength={72}
              disabled={pending}
              className={fieldClass}
              placeholder={t("Ketik ulang kata sandi")}
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              aria-invalid={errors.confirm ? true : undefined}
              aria-describedby={
                errors.confirm ? "reset-confirm-error" : undefined
              }
            />
            {errors.confirm ? (
              <p
                id="reset-confirm-error"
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
            {pending ? t("Memproses...") : t("Simpan kata sandi baru")}
          </Button>
        </form>
      )}

      {notice ? (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-hover)] px-3 py-2 text-[12.5px] leading-relaxed text-[var(--app-text-soft)]"
        >
          {t(notice)}
        </p>
      ) : null}

      <p className="mt-6 flex items-start justify-center gap-1.5 border-t border-[var(--app-line)] pt-4 text-center text-[11.5px] leading-relaxed text-[var(--app-muted)]">
        <Lock
          size={12}
          strokeWidth={1.9}
          aria-hidden="true"
          className="mt-[2px] flex-none"
        />
        <span>
          {t(
            "Kata sandi dikirim langsung ke Supabase Auth lewat HTTPS dan tidak disimpan di aplikasi ini.",
          )}
        </span>
      </p>
    </>
  );
}
