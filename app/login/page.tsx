"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";
import BrandMark from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Mode = "masuk" | "daftar";
type FieldErrors = Partial<Record<"name" | "email" | "password", string>>;

const fieldClass =
  "h-10 rounded-lg border-[var(--app-line-strong)] bg-[var(--app-surface)] px-3 text-[13.5px] text-[var(--app-text)] placeholder:text-[var(--app-muted)] focus-visible:border-[var(--app-ring)] focus-visible:ring-0";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("masuk");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: Mode) => {
    setMode(next);
    setErrors({});
    setNotice(null);
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (mode === "daftar" && name.trim().length < 2) {
      next.name = "Nama minimal 2 karakter.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Masukkan alamat email yang valid.";
    }
    if (password.length < 8) {
      next.password = "Kata sandi minimal 8 karakter.";
    }
    return next;
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setNotice(null);
      return;
    }
    setNotice(
      "Form belum tersambung ke backend. Akun belum dibuat dan kamu belum masuk."
    );
  };

  const isSignUp = mode === "daftar";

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

        <h1 className="mt-5 text-[22px] leading-tight font-semibold tracking-[-0.01em]">
          {isSignUp ? "Buat akun BrekVerse AI" : "Masuk ke BrekVerse AI"}
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--app-muted)]">
          {isSignUp
            ? "Simpan tugas, catatan, dan riwayat chat di satu tempat."
            : "Lanjutkan tugas, catatan, dan riwayat chat kamu."}
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-8 space-y-4">
          {isSignUp ? (
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-[13px] text-[var(--app-text-soft)]">
                Nama
              </Label>
              <Input
                id="name"
                name="name"
                autoComplete="name"
                className={fieldClass}
                placeholder="Nama lengkap"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? "name-error" : undefined}
              />
              {errors.name ? (
                <p id="name-error" className="text-[12px] text-red-500 dark:text-red-400">
                  {errors.name}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-[13px] text-[var(--app-text-soft)]">
              Email
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              className={fieldClass}
              placeholder="nama@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "email-error" : undefined}
            />
            {errors.email ? (
              <p id="email-error" className="text-[12px] text-red-500 dark:text-red-400">
                {errors.email}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-[13px] text-[var(--app-text-soft)]">
              Kata sandi
            </Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              className={fieldClass}
              placeholder="Minimal 8 karakter"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? "password-error" : undefined}
            />
            {errors.password ? (
              <p id="password-error" className="text-[12px] text-red-500 dark:text-red-400">
                {errors.password}
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            className="mt-1 h-10 w-full rounded-lg bg-[var(--app-contrast)] text-[13.5px] font-medium text-[var(--app-contrast-text)] hover:opacity-90"
          >
            {isSignUp ? "Daftar" : "Masuk"}
          </Button>
        </form>

        {notice ? (
          <p
            role="status"
            className="mt-4 text-center text-[12.5px] leading-relaxed text-[var(--app-muted)]"
          >
            {notice}
          </p>
        ) : null}

        <p className="mt-6 text-center text-[13px] text-[var(--app-muted)]">
          {isSignUp ? "Sudah punya akun? " : "Belum punya akun? "}
          <button
            type="button"
            onClick={() => switchMode(isSignUp ? "masuk" : "daftar")}
            className="font-medium text-[var(--app-text)] underline underline-offset-4 hover:opacity-75"
          >
            {isSignUp ? "Masuk" : "Daftar"}
          </button>
        </p>

        <p className="mt-10 text-center text-[11.5px] leading-relaxed text-[var(--app-muted)]">
          Autentikasi belum tersambung ke backend. Form ini belum membuat akun
          atau menyimpan data.
        </p>
      </div>
    </main>
  );
}

