"use client";

import Link from "next/link";
import { Check, Lock } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { validateAuthForm } from "@/features/auth/schemas/auth.schema";
import {
  requestPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from "@/features/auth/services/auth.service";
import type {
  AuthFieldErrors,
  AuthMode,
  AuthFormValues,
} from "@/features/auth/types/auth.types";
import { mapAuthError } from "@/features/auth/utils/auth-helpers";
import { useTranslate } from "@/lib/i18n";
import { supabaseConfigured } from "@/lib/supabase/client";

type AuthFormProps = {
  idPrefix?: string;
  initialMode?: AuthMode;
  initialNotice?: string | null;
  routeLinks?: boolean;
  headingId?: string;
  as?: "h1" | "h2";
  redirectTo?: string;
  onAuthenticated?: () => void;
};

function GoogleMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.86c2.26-2.09 3.56-5.17 3.56-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28V6.63H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.37l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.29 6.63l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

const fieldClass =
  "h-10 rounded-lg border-[var(--app-line-strong)] bg-[var(--app-surface)] px-3 text-[13.5px] text-[var(--app-text)] placeholder:text-[var(--app-muted)] focus-visible:border-[var(--app-ring)] focus-visible:ring-0";

const COPY: Record<AuthMode, { title: string; subtitle: string; submit: string }> =
  {
    masuk: {
      title: "Masuk ke BrekVerse AI",
      subtitle: "Lanjutkan tugas, catatan, dan riwayat chat kamu.",
      submit: "Masuk",
    },
    daftar: {
      title: "Buat akun BrekVerse AI",
      subtitle: "Simpan tugas, catatan, dan riwayat chat di satu tempat.",
      submit: "Daftar",
    },
    lupa: {
      title: "Atur ulang kata sandi",
      subtitle:
        "Masukkan email akunmu. Kami akan mengirim tautan untuk membuat kata sandi baru.",
      submit: "Kirim tautan",
    },
  };

export default function AuthForm({
  idPrefix = "auth",
  initialMode = "masuk",
  initialNotice = null,
  routeLinks = false,
  headingId,
  as = "h2",
  redirectTo = "/",
  onAuthenticated,
}: AuthFormProps) {
  const t = useTranslate();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [completed, setCompleted] = useState<"daftar" | "lupa" | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<AuthFieldErrors>({});
  const [notice, setNotice] = useState<string | null>(initialNotice);
  const [pending, setPending] = useState(false);
  const [googlePending, setGooglePending] = useState(false);

  const copy = {
    title: t(COPY[mode].title),
    subtitle: t(COPY[mode].subtitle),
    submit: t(COPY[mode].submit),
  };
  const Heading = as;
  const isSignUp = mode === "daftar";
  const isReset = mode === "lupa";
  const headingText =
    completed === "daftar"
      ? t("Cek email kamu")
      : completed === "lupa"
        ? t("Tautan atur ulang dikirim")
        : copy.title;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setCompleted(null);
    setErrors({});
    setNotice(null);
    setGooglePending(false);
  };

  const startGoogleSignIn = async () => {
    if (pending || googlePending) return;
    if (!supabaseConfigured) {
      setNotice(
        "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di .env.local lalu jalankan ulang aplikasi.",
      );
      return;
    }
    setGooglePending(true);
    setNotice(null);
    try {
      const nextPath =
        redirectTo.startsWith("/") && !redirectTo.startsWith("//")
          ? redirectTo
          : "/";
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { error } = await signInWithGoogle(callbackUrl);
      if (error) {
        setNotice(mapAuthError(error));
      }
    } catch (error) {
      setNotice(
        error instanceof Error
          ? mapAuthError(error)
          : "Tidak bisa menghubungi server. Periksa koneksi internetmu lalu coba lagi.",
      );
    } finally {
      setGooglePending(false);
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const values: AuthFormValues = { name, email, password, confirm };
    const next = validateAuthForm(mode, values);
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setNotice(null);
      return;
    }

    if (!supabaseConfigured) {
      setNotice(
        "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di .env.local lalu jalankan ulang aplikasi."
      );
      return;
    }

    setPending(true);
    setNotice(null);

    try {
      if (isReset) {
        const { error } = await requestPasswordReset(email.trim());
        if (error) {
          setNotice(mapAuthError(error));
          return;
        }
        setCompleted("lupa");
        return;
      }

      if (mode === "masuk") {
        const { error } = await signInWithEmail(email.trim(), password);
        if (error) {
          setNotice(mapAuthError(error));
          return;
        }
        onAuthenticated?.();
        return;
      }

      const { data, error } = await signUpWithEmail(
        name.trim(),
        email.trim(),
        password,
      );
      if (error) {
        setNotice(mapAuthError(error));
        return;
      }
      if (data.session) {
        onAuthenticated?.();
        return;
      }
      setCompleted("daftar");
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

  const errorText = (key: keyof AuthFieldErrors) =>
    errors[key] ? (
      <p
        id={`${idPrefix}-${key}-error`}
        className="text-[12px] text-red-500 dark:text-red-400"
      >
        {t(errors[key])}
      </p>
    ) : null;

  if (completed) {
    return (
      <div className="mt-1">
        <span className="mt-4 grid size-9 place-items-center rounded-full bg-[var(--app-hover)] text-[var(--app-text-soft)]">
          <Check size={17} strokeWidth={2} aria-hidden="true" />
        </span>
        <Heading
          id={headingId}
          className="mt-4 text-[22px] leading-tight font-semibold tracking-[-0.01em]"
        >
          {headingText}
        </Heading>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
          {completed === "daftar"
            ? `${t("Kami mengirim tautan konfirmasi ke")} ${email.trim()}. ${t(
                "Buka tautan itu, lalu masuk kembali.",
              )}`
            : `${t("Jika")} ${email.trim()} ${t(
                "terdaftar, kamu akan menerima email berisi tautan untuk membuat kata sandi baru.",
              )}`}
        </p>
        {routeLinks ? (
          <Link
            href="/auth/sign-in"
            className="mt-6 flex h-10 w-full items-center justify-center rounded-lg bg-[var(--app-contrast)] text-[13.5px] font-medium text-[var(--app-contrast-text)] hover:opacity-90"
          >
            {t("Kembali ke masuk")}
          </Link>
        ) : (
          <Button
            type="button"
            onClick={() => switchMode("masuk")}
            className="mt-6 h-10 w-full rounded-lg bg-[var(--app-contrast)] text-[13.5px] font-medium text-[var(--app-contrast-text)] hover:opacity-90"
          >
            {t("Kembali ke masuk")}
          </Button>
        )}
      </div>
    );
  }

  return (
    <>
      <Heading
        id={headingId}
        className="mt-5 text-[22px] leading-tight font-semibold tracking-[-0.01em]"
      >
        {headingText}
      </Heading>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
        {copy.subtitle}
      </p>

      {!supabaseConfigured ? (
        <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12px] leading-relaxed text-amber-700 dark:text-amber-300">
          {t(
            "Supabase belum dikonfigurasi di lingkungan ini. Isi kredensial di .env.local untuk mengaktifkan autentikasi.",
          )}
        </p>
      ) : null}

      {!isReset ? (
        <div className="mt-5 space-y-3">
          <Button
            type="button"
            onClick={() => void startGoogleSignIn()}
            disabled={pending || googlePending}
            aria-busy={googlePending}
            className="h-10 w-full rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-surface)] text-[13.5px] font-medium text-[var(--app-text)] hover:bg-[var(--app-hover)] disabled:opacity-60"
          >
            <GoogleMark />
            {googlePending
              ? t("Mengalihkan...")
              : isSignUp
                ? t("Daftar dengan Google")
                : t("Masuk dengan Google")}
          </Button>
          <p className="text-center text-[11.5px] leading-relaxed text-[var(--app-muted)]">
            {t(
              "Login Google meminta izin baca dan kirim email lewat Gmail API. Izin bisa dicabut kapan saja dari akun Google kamu.",
            )}
          </p>
          <div className="flex items-center gap-3 text-[11.5px] text-[var(--app-muted)]">
            <span className="h-px flex-1 bg-[var(--app-line)]" />
            <span>{t("atau")}</span>
            <span className="h-px flex-1 bg-[var(--app-line)]" />
          </div>
        </div>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        {isSignUp ? (
          <div className="space-y-1.5">
            <Label
              htmlFor={`${idPrefix}-name`}
              className="text-[13px] text-[var(--app-text-soft)]"
            >
              {t("Nama")}
            </Label>
            <Input
              id={`${idPrefix}-name`}
              name="name"
              autoComplete="name"
              maxLength={80}
              disabled={pending}
              className={fieldClass}
              placeholder={t("Nama lengkap")}
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={
                errors.name ? `${idPrefix}-name-error` : undefined
              }
            />
            {errorText("name")}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label
            htmlFor={`${idPrefix}-email`}
            className="text-[13px] text-[var(--app-text-soft)]"
          >
            Email
          </Label>
          <Input
            id={`${idPrefix}-email`}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            disabled={pending}
            className={fieldClass}
            placeholder="nama@email.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={
              errors.email ? `${idPrefix}-email-error` : undefined
            }
          />
          {errorText("email")}
        </div>

        {!isReset ? (
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <Label
                htmlFor={`${idPrefix}-password`}
                className="text-[13px] text-[var(--app-text-soft)]"
              >
                {t("Kata sandi")}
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
              id={`${idPrefix}-password`}
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isSignUp ? "new-password" : "current-password"}
              maxLength={72}
              disabled={pending}
              className={fieldClass}
              placeholder={
                isSignUp ? t("Minimal 8 karakter") : t("Kata sandi kamu")
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={
                errors.password
                  ? `${idPrefix}-password-error`
                  : isSignUp
                    ? `${idPrefix}-password-hint`
                    : undefined
              }
            />
            {errorText("password")}
            {isSignUp && !errors.password ? (
              <p
                id={`${idPrefix}-password-hint`}
                className="text-[11.5px] leading-relaxed text-[var(--app-muted)]"
              >
                {t(
                  "Minimal 8 karakter. Gunakan kombinasi huruf, angka, dan simbol.",
                )}
              </p>
            ) : null}
            {mode === "masuk" ? (
              <div className="flex justify-end">
                {routeLinks ? (
                  <Link
                    href="/auth/forgot-password"
                    className="text-[12px] font-medium text-[var(--app-text-soft)] underline underline-offset-4 hover:text-[var(--app-text)]"
                  >
                    {t("Lupa kata sandi?")}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode("lupa")}
                    className="text-[12px] font-medium text-[var(--app-text-soft)] underline underline-offset-4 hover:text-[var(--app-text)]"
                  >
                    {t("Lupa kata sandi?")}
                  </button>
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        {isSignUp ? (
          <div className="space-y-1.5">
            <Label
              htmlFor={`${idPrefix}-confirm`}
              className="text-[13px] text-[var(--app-text-soft)]"
            >
              {t("Ulangi kata sandi")}
            </Label>
            <Input
              id={`${idPrefix}-confirm`}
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
                errors.confirm ? `${idPrefix}-confirm-error` : undefined
              }
            />
            {errorText("confirm")}
          </div>
        ) : null}

        <Button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="mt-1 h-10 w-full rounded-lg bg-[var(--app-contrast)] text-[13.5px] font-medium text-[var(--app-contrast-text)] hover:opacity-90 disabled:opacity-60"
        >
          {pending ? t("Memproses...") : copy.submit}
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
        {routeLinks ? (
          isReset ? (
            <>
              {t("Ingat kata sandi?")}{" "}
              <Link
                href="/auth/sign-in"
                className="font-medium text-[var(--app-text)] underline underline-offset-4 hover:opacity-75"
              >
                {t("Masuk")}
              </Link>
            </>
          ) : isSignUp ? (
            <>
              {t("Sudah punya akun?")}{" "}
              <Link
                href="/auth/sign-in"
                className="font-medium text-[var(--app-text)] underline underline-offset-4 hover:opacity-75"
              >
                {t("Masuk")}
              </Link>
            </>
          ) : (
            <>
              {t("Belum punya akun?")}{" "}
              <Link
                href="/auth/sign-up"
                className="font-medium text-[var(--app-text)] underline underline-offset-4 hover:opacity-75"
              >
                {t("Daftar")}
              </Link>
            </>
          )
        ) : isReset ? (
          <>
            {t("Ingat kata sandi?")}{" "}
            <button
              type="button"
              onClick={() => switchMode("masuk")}
              className="font-medium text-[var(--app-text)] underline underline-offset-4 hover:opacity-75"
            >
              {t("Masuk")}
            </button>
          </>
        ) : isSignUp ? (
          <>
            {t("Sudah punya akun?")}{" "}
            <button
              type="button"
              onClick={() => switchMode("masuk")}
              className="font-medium text-[var(--app-text)] underline underline-offset-4 hover:opacity-75"
            >
              {t("Masuk")}
            </button>
          </>
        ) : (
          <>
            {t("Belum punya akun?")}{" "}
            <button
              type="button"
              onClick={() => switchMode("daftar")}
              className="font-medium text-[var(--app-text)] underline underline-offset-4 hover:opacity-75"
            >
              {t("Daftar")}
            </button>
          </>
        )}
      </p>

      <p className="mt-6 flex items-start justify-center gap-1.5 border-t border-[var(--app-line)] pt-4 text-center text-[11.5px] leading-relaxed text-[var(--app-muted)]">
        <Lock
          size={12}
          strokeWidth={1.9}
          aria-hidden="true"
          className="mt-[2px] flex-none"
        />
        <span>
          {t(
            "",
          )}
        </span>
      </p>
    </>
  );
}
