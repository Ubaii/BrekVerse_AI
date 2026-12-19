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
