import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Token Google yang tersimpan di sesi Supabase setelah login OAuth.
 * Hanya untuk dipakai route server (`src/app/api/**`); jangan kirim
 * `accessToken` ke komponen klien.
 */
export type GoogleProviderSession = {
  accessToken: string;
  hasRefreshToken: boolean;
  email: string | null;
};

export async function getGoogleProviderSession(): Promise<GoogleProviderSession | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;

    const session = data.session;
    const accessToken = session?.provider_token?.trim();
    if (!session || !accessToken) return null;

    return {
      accessToken,
      hasRefreshToken: Boolean(session.provider_refresh_token),
      email: session.user.email ?? null,
    };
  } catch {
    // Supabase belum dikonfigurasi atau cookie sesi tidak terbaca.
    return null;
  }
}
