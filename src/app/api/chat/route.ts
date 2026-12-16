import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { NextRequest } from "next/server";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const MAX_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 8_000;
const MAX_TOTAL_LENGTH = 24_000;
const MAX_BODY_BYTES = 32_000;
const FREE_PROMPT_LIMIT = 5;
const TRIAL_COOKIE = "brekverse-chat-trial";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorResponse(
  error: string,
  status: number,
  extra: Record<string, unknown> = {},
) {
  return NextResponse.json({ error, ...extra }, { status });
}

function readPromptCount(cookie: string | undefined, secret: string): number {
  if (!cookie) return 0;
  const [countValue, signature] = cookie.split(".");
  if (!/^[0-5]$/.test(countValue ?? "") || !signature) return 0;

  const expected = createHmac("sha256", secret)
    .update(`brekverse-chat-trial:${countValue}`)
    .digest();
  const supplied = Buffer.from(signature, "base64url");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return 0;
  }

  return Number(countValue);
}

function createPromptCountCookie(count: number, secret: string): string {
  const signature = createHmac("sha256", secret)
    .update(`brekverse-chat-trial:${count}`)
    .digest("base64url");
  return `${count}.${signature}`;
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return errorResponse("Permintaan terlalu besar.", 413);
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return errorResponse("Permintaan tidak diizinkan.", 403);
      }
    } catch {
      return errorResponse("Permintaan tidak diizinkan.", 403);
    }
  }

  const apiKey =
    process.env.OPENROUTER_API_KEY ||
    process.env["API-KEY-OPENROUTER"];
  if (!apiKey) {
    return errorResponse(
      "API OpenRouter belum dikonfigurasi. Isi OPENROUTER_API_KEY di .env.local.",
      503,
    );
  }

  let userIsAuthenticated = false;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error: authError } = await supabase.auth.getUser();
      userIsAuthenticated = !authError && Boolean(data.user);
    } catch {
      return errorResponse("Tidak dapat memverifikasi sesi akun.", 503);
    }
  }

  const promptCount = userIsAuthenticated
    ? 0
    : readPromptCount(request.cookies.get(TRIAL_COOKIE)?.value, apiKey);
  if (!userIsAuthenticated && promptCount >= FREE_PROMPT_LIMIT) {
    return errorResponse(
      "Batas 5 prompt gratis sudah habis. Masuk untuk melanjutkan.",
      401,
      { requiresSignIn: true, remainingFreePrompts: 0 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse("Format permintaan tidak valid.", 400);
  }

  if (!isRecord(payload) || !Array.isArray(payload.messages)) {
    return errorResponse("Pesan chat tidak valid.", 400);
  }
  if (payload.messages.length === 0 || payload.messages.length > MAX_MESSAGES) {
    return errorResponse("Jumlah pesan melebihi batas.", 400);
  }

  const messages: ChatMessage[] = [];
  let totalLength = 0;
  for (const item of payload.messages) {
    if (
      !isRecord(item) ||
      (item.role !== "user" && item.role !== "assistant") ||
      typeof item.content !== "string"
    ) {
      return errorResponse("Format pesan tidak valid.", 400);
    }

    const content = item.content.trim();
    if (!content || content.length > MAX_MESSAGE_LENGTH) {
      return errorResponse("Pesan kosong atau terlalu panjang.", 400);
    }

    totalLength += content.length;
    if (totalLength > MAX_TOTAL_LENGTH) {
      return errorResponse("Riwayat chat terlalu panjang. Mulai percakapan baru.", 400);
    }
    messages.push({ role: item.role, content });
  }

  if (!messages.some((message) => message.role === "user")) {
    return errorResponse("Pesan pengguna tidak ditemukan.", 400);
  }

  let openRouterResponse: Response;
  try {
    openRouterResponse = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": new URL(request.url).origin,
        "X-OpenRouter-Title": "BrekVerse AI",
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "openrouter/auto",
        messages,
        max_tokens: 1_000,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(45_000),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return errorResponse("OpenRouter terlalu lama merespons. Coba lagi.", 504);
    }
    return errorResponse("Tidak dapat menghubungi OpenRouter. Coba lagi.", 502);
  }

  if (!openRouterResponse.ok) {
    if (openRouterResponse.status === 401 || openRouterResponse.status === 403) {
      return errorResponse("API key OpenRouter tidak valid atau tidak diizinkan.", 502);
    }
    if (openRouterResponse.status === 402) {
      return errorResponse("Saldo atau batas penggunaan OpenRouter tidak mencukupi.", 502);
    }
    if (openRouterResponse.status === 404) {
      return errorResponse("Model OpenRouter tidak tersedia untuk akun ini.", 502);
    }
    if (openRouterResponse.status === 429) {
      return errorResponse("Batas permintaan OpenRouter tercapai. Coba lagi nanti.", 429);
    }
    return errorResponse("OpenRouter gagal memproses pesan. Coba lagi.", 502);
  }

  let result: unknown;
  try {
    result = await openRouterResponse.json();
  } catch {
    return errorResponse("OpenRouter mengirim respons yang tidak valid.", 502);
  }

  if (!isRecord(result) || !Array.isArray(result.choices)) {
    return errorResponse("OpenRouter tidak mengirim jawaban yang valid.", 502);
  }

  const firstChoice = result.choices[0];
  if (!isRecord(firstChoice) || !isRecord(firstChoice.message)) {
    return errorResponse("OpenRouter tidak mengirim jawaban yang valid.", 502);
  }

  const reply = firstChoice.message.content;
  if (typeof reply !== "string" || !reply.trim()) {
    return errorResponse("OpenRouter tidak mengirim jawaban teks.", 502);
  }

  const nextCount = promptCount + 1;
  const remainingFreePrompts = userIsAuthenticated
    ? null
    : FREE_PROMPT_LIMIT - nextCount;
  const response = NextResponse.json({ reply, remainingFreePrompts });

  if (!userIsAuthenticated) {
    response.cookies.set(
      TRIAL_COOKIE,
      createPromptCountCookie(nextCount, apiKey),
      {
        httpOnly: true,
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
    );
  }

  return response;
}
