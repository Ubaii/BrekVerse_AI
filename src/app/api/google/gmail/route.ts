import { NextResponse } from "next/server";
import { getGoogleProviderSession } from "@/lib/google/provider-session";

const GMAIL_PROFILE_URL =
  "https://gmail.googleapis.com/gmail/v1/users/me/profile";

const GMAIL_API_TIMEOUT_MS = 10_000;

/**
 * Status akses Gmail untuk sesi login Google saat ini.
 * Dipakai untuk memastikan token dari login benar-benar bisa memanggil
 * Gmail API. Token tidak pernah dikembalikan ke pemanggil.
 */
export async function GET() {
  const session = await getGoogleProviderSession();
  if (!session) {
    return NextResponse.json(
      {
        connected: false,
        reason:
          "Belum ada token Google. Masuk dengan Google dan setujui izin Gmail.",
      },
      { status: 401 },
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GMAIL_API_TIMEOUT_MS);
  try {
    const response = await fetch(GMAIL_PROFILE_URL, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
      cache: "no-store",
      signal: controller.signal,
    });

    if (response.status === 401 || response.status === 403) {
      return NextResponse.json(
        {
          connected: false,
          reason:
            "Token Google tidak memiliki izin Gmail. Keluar lalu masuk lagi dengan Google dan setujui izin Gmail.",
        },
        { status: 403 },
      );
    }
    if (!response.ok) {
      return NextResponse.json(
        {
          connected: false,
          reason: `Gmail API menolak permintaan (HTTP ${response.status}).`,
        },
        { status: 502 },
      );
    }

    const profile: unknown = await response.json();
    const data =
      profile && typeof profile === "object"
        ? (profile as { emailAddress?: unknown; messagesTotal?: unknown })
        : {};

    return NextResponse.json({
      connected: true,
      email:
        typeof data.emailAddress === "string"
          ? data.emailAddress
          : session.email,
      messages_total:
        typeof data.messagesTotal === "number" ? data.messagesTotal : null,
      has_refresh_token: session.hasRefreshToken,
    });
  } catch {
    return NextResponse.json(
      { connected: false, reason: "Gmail API tidak dapat dihubungi." },
      { status: 504 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
