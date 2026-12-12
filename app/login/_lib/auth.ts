"use client";

import type { AuthError, User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { getSupabase, supabaseConfigured } from "../../../lib/supabase/client";

export type AuthState = {
  /** False selama sesi awal masih dibaca dari penyimpanan. */
  ready: boolean;
  user: User | null;
};

/**
 * Membaca sesi Supabase dan mengikuti perubahan masuk/keluar.
 * Sesi disimpan oleh Supabase Auth, bukan oleh kode aplikasi.
 */
export function useAuthUser(): AuthState {
  const [state, setState] = useState<AuthState>(() => ({
    ready: !supabaseConfigured,
    user: null,
  }));

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setState({ ready: true, user: data.session?.user ?? null });
      })
      .catch(() => {
        if (active) setState({ ready: true, user: null });
      });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({ ready: true, user: session?.user ?? null });
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return state;
}

export async function signOutCurrentUser(): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) {
    return "Supabase belum dikonfigurasi.";
  }
  const { error } = await supabase.auth.signOut();
  return error ? mapAuthError(error) : null;
}

/**
 * Mengubah pesan teknis Supabase menjadi kalimat yang aman dan mudah dipahami.
 * Pesan sengaja tidak membocorkan apakah sebuah email terdaftar.
 */
export function mapAuthError(error: AuthError | Error | null): string {
  if (!error) return "Terjadi kesalahan. Coba lagi.";
  const code = "code" in error ? error.code ?? "" : "";
  const message = error.message.toLowerCase();

  if (
    code === "invalid_credentials" ||
    message.includes("invalid login credentials")
  ) {
    return "Email atau kata sandi salah.";
  }
  if (
    code === "email_not_confirmed" ||
    message.includes("email not confirmed")
  ) {
    return "Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masukmu.";
  }
  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    message.includes("already registered") ||
    message.includes("already been registered")
  ) {
    return "Email sudah terdaftar. Coba masuk atau atur ulang kata sandi.";
  }
  if (
    code === "weak_password" ||
    message.includes("password should be") ||
    message.includes("weak password")
  ) {
    return "Kata sandi terlalu lemah. Gunakan minimal 8 karakter.";
  }
  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    code === "over_sms_send_rate_limit" ||
    message.includes("rate limit")
  ) {
    return "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.";
  }
  if (
    code === "session_not_found" ||
    code === "refresh_token_not_found" ||
    message.includes("auth session missing")
  ) {
    return "Sesi tidak ditemukan. Minta tautan atur ulang baru.";
  }
  if (
    code === "same_password" ||
    message.includes("different from the old password")
  ) {
    return "Kata sandi baru harus berbeda dari kata sandi sebelumnya.";
  }
  if (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("network request failed")
  ) {
    return "Tidak bisa menghubungi server. Periksa koneksi internetmu.";
  }
  return "Terjadi kesalahan saat memproses permintaan. Coba lagi.";
}
