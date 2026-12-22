import { getSupabase } from "@/lib/supabase/client";
import { mapAuthError } from "@/features/auth/utils/auth-helpers";

function requireSupabase() {
  const supabase = getSupabase();
  if (!supabase) {
    throw new Error("Supabase belum dikonfigurasi.");
  }
  return supabase;
}

export function signInWithEmail(email: string, password: string) {
  return requireSupabase().auth.signInWithPassword({ email, password });
}

/**
 * Izin Gmail yang diminta saat login Google.
 * Token hasil login disimpan di sesi Supabase (`provider_token`) dan hanya
 * dibaca oleh route server Next.js; token tidak pernah dikirim ke browser.
 */
export const GMAIL_SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.send",
].join(" ");

export function signInWithGoogle(redirectTo: string) {
  return requireSupabase().auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      scopes: GMAIL_SCOPES,
      queryParams: {
        access_type: "offline",
        include_granted_scopes: "true",
        prompt: "consent select_account",
      },
    },
  });
}

export function signUpWithEmail(
  name: string,
  email: string,
  password: string,
) {
  return requireSupabase().auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: `${window.location.origin}/auth/callback?next=/auth/verify-email`,
    },
  });
}

export function requestPasswordReset(email: string) {
  return requireSupabase().auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
  });
}

export function updatePassword(password: string) {
  return requireSupabase().auth.updateUser({ password });
}

export async function signOutCurrentUser(): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return "Supabase belum dikonfigurasi.";

  const { error } = await supabase.auth.signOut();
  return error ? mapAuthError(error) : null;
}
