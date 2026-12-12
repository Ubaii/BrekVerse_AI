"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Lock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import BrandMark from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mapAuthError } from "../_lib/auth";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";

type Status = "checking" | "ready" | "invalid";
type FormErrors = { password?: string; confirm?: string; form?: string };

const fieldClass =
  "h-10 rounded-lg border-[var(--app-line-strong)] bg-[var(--app-surface)] px-3 text-[13.5px] text-[var(--app-text)] placeholder:text-[var(--app-muted)] focus-visible:border-[var(--app-ring)] focus-visible:ring-0";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!supabaseConfigured) return;
    const supabase = getSupabase();
    if (!supabase) return;

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setStatus(data.session ? "ready" : "invalid");
      })
      .catch(() => {
        if (active) setStatus("invalid");
      });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN")) {
        setStatus("ready");
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    const next: FormErrors = {};
    if (password.length < 8) {
      next.password = "Kata sandi minimal 8 karakter.";
    } else if (password.length > 72) {
      next.password = "Kata sandi maksimal 72 karakter.";
    }
    if (confirm !== password) {
      next.confirm = "Ulangi kata sandi dengan benar.";
    }

    const supabase = getSupabase();
    if (!supabase) {
      next.form =
        "Supabase belum dikonfigurasi. Isi kredensial di .env.local lalu coba lagi.";
    }

    setErrors(next);
    if (Object.keys(next).length > 0 || !supabase) return;

    setPending(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrors({ form: mapAuthError(error) });
        return;
      }
      // Setelah kata sandi diganti, akhiri semua sesi agar perangkat lain
      // harus masuk ulang dengan kata sandi baru.
      await supabase.auth.signOut({ scope: "global" });
      setDone(true);
    } catch {
      setErrors({
        form: "Tidak bisa menghubungi server. Periksa koneksi internetmu lalu coba lagi.",
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center bg-[var(--app-bg)] px-5 py-12 text-[var(--app-text)]">
      <Link
        href="/"
        className="absolute top-5 left-5 inline-flex items-center gap-2 text-[13px] text-[var(--app-muted)] transition-colors hover:text-[var(--app-text)]"
      >
        <ArrowLeft size={15} strokeWidth={1.7} />
        Kembali ke aplikasi
      </Link>

      <div className="w-full max-w-[360px]">
        <span className="grid size-9 place-items-center rounded-[10px] bg-[var(--app-contrast)] text-[var(--app-contrast-text)]">
          <BrandMark className="size-5" />
        </span>

        {!supabaseConfigured ? (
          <>
            <h1 className="mt-5 text-[22px] leading-tight font-semibold tracking-[-0.01em]">
              Atur ulang kata sandi
            </h1>
            <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12.5px] leading-relaxed text-amber-700 dark:text-amber-300">
              Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan
              NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local agar tautan atur ulang
              bisa dipakai.
            </p>
          </>
        ) : done ? (
          <>
            <span className="mt-5 grid size-9 place-items-center rounded-full bg-[var(--app-hover)] text-[var(--app-text-soft)]">
              <Check size={17} strokeWidth={2} aria-hidden="true" />
            </span>
            <h1 className="mt-4 text-[22px] leading-tight font-semibold tracking-[-0.01em]">
              Kata sandi diperbarui
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
              Semua sesi sudah diakhiri. Masuk kembali dengan kata sandi barumu.
            </p>
            <Button
              type="button"
              onClick={() => router.push("/")}
              className="mt-6 h-10 w-full rounded-lg bg-[var(--app-contrast)] text-[13.5px] font-medium text-[var(--app-contrast-text)] hover:opacity-90"
            >
              Kembali ke aplikasi
            </Button>
          </>
        ) : status === "invalid" ? (
          <>
            <h1 className="mt-5 text-[22px] leading-tight font-semibold tracking-[-0.01em]">
              Tautan tidak valid
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
              Tautan atur ulang sudah kedaluwarsa atau sudah dipakai. Minta
              tautan baru dari halaman masuk.
            </p>
            <Button
              type="button"
              onClick={() => router.push("/auth/login")}
              className="mt-6 h-10 w-full rounded-lg bg-[var(--app-contrast)] text-[13.5px] font-medium text-[var(--app-contrast-text)] hover:opacity-90"
            >
              Minta tautan baru
            </Button>
          </>
        ) : status === "checking" ? (
          <>
            <h1 className="mt-5 text-[22px] leading-tight font-semibold tracking-[-0.01em]">
              Memeriksa tautan
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
              Tunggu sebentar, kami sedang memvalidasi sesi atur ulang.
            </p>
          </>
        ) : (
          <>
            <h1 className="mt-5 text-[22px] leading-tight font-semibold tracking-[-0.01em]">
              Buat kata sandi baru
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
              Masukkan kata sandi baru untuk akunmu. Minimal 8 karakter.
            </p>

            <form onSubmit={onSubmit} noValidate className="mt-7 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <Label
                    htmlFor="reset-password"
                    className="text-[13px] text-[var(--app-text-soft)]"
                  >
                    Kata sandi baru
                  </Label>
                  <button
                    type="button"
                    className="text-[11.5px] font-medium text-[var(--app-muted)] underline underline-offset-4 hover:text-[var(--app-text)]"
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((value) => !value)}
                  >
                    {showPassword ? "Sembunyikan" : "Tampilkan"}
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
                  placeholder="Minimal 8 karakter"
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
                    {errors.password}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="reset-confirm"
                  className="text-[13px] text-[var(--app-text-soft)]"
                >
                  Ulangi kata sandi
                </Label>
                <Input
                  id="reset-confirm"
                  name="confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  maxLength={72}
                  disabled={pending}
                  className={fieldClass}
                  placeholder="Ketik ulang kata sandi"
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
                    {errors.confirm}
                  </p>
                ) : null}
              </div>

              <Button
                type="submit"
                disabled={pending}
                aria-busy={pending}
                className="mt-1 h-10 w-full rounded-lg bg-[var(--app-contrast)] text-[13.5px] font-medium text-[var(--app-contrast-text)] hover:opacity-90 disabled:opacity-60"
              >
                {pending ? "Menyimpan..." : "Simpan kata sandi"}
              </Button>
            </form>

            {errors.form ? (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-hover)] px-3 py-2 text-[12.5px] leading-relaxed text-[var(--app-text-soft)]"
              >
                {errors.form}
              </p>
            ) : null}
          </>
        )}

        <p className="mt-6 flex items-start justify-center gap-1.5 border-t border-[var(--app-line)] pt-4 text-center text-[11.5px] leading-relaxed text-[var(--app-muted)]">
          <Lock
            size={12}
            strokeWidth={1.9}
            aria-hidden="true"
            className="mt-[2px] flex-none"
          />
          <span>
            Kata sandi dikirim langsung ke Supabase Auth lewat HTTPS dan tidak
            disimpan di aplikasi ini.
          </span>
        </p>
      </div>
    </main>
  );
}
