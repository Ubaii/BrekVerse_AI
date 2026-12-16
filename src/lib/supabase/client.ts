import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * True hanya jika URL dan publishable/anon key tersedia saat build/run.
 * Keamanan data tetap bergantung pada Row Level Security di proyek Supabase.
 */
export const supabaseConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

/** Satu instance Supabase untuk seluruh aplikasi di browser. */
export function getSupabase(): SupabaseClient | null {
  if (!url || !key) return null;
  if (!client) {
    client = createBrowserClient(url, key, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
      },
    });
  }
  return client;
}
