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
const DEFAULT_OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

type ChatProvider = "openrouter" | "ninerouter";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getOpenRouterApiKey(): string {
  return (
    process.env.OPENROUTER_API_KEY?.trim() ||
    process.env["API-KEY-OPENROUTER"]?.trim() ||
    ""
  );
}

export async function GET() {
  const openRouterApiKey = getOpenRouterApiKey();
  const openRouterBaseUrl =
    process.env.OPENROUTER_BASE_URL?.trim() || DEFAULT_OPENROUTER_BASE_URL;
  const openRouterModel =
    process.env.OPENROUTER_MODEL?.trim() || "openrouter/free";
  const ninerouterModel = process.env.NINEROUTER_MODEL?.trim() || null;
  const openrouterAvailable = Boolean(
    openRouterApiKey && openRouterBaseUrl && openRouterModel,
  );
  const ninerouterAvailable = Boolean(
    process.env.NINEROUTER_API_KEY?.trim() &&
      process.env.NINEROUTER_BASE_URL?.trim() &&
      ninerouterModel,
  );

  return NextResponse.json(
    {
      openrouterAvailable,
      ninerouterAvailable,
      ninerouterModel,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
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

  const openRouterApiKey = getOpenRouterApiKey();
  const ninerouterApiKey = process.env.NINEROUTER_API_KEY?.trim() || "";
  const trialSecret =
    process.env.CHAT_TRIAL_SECRET?.trim() ||
    openRouterApiKey ||
    ninerouterApiKey;
  if (!trialSecret) {
    return errorResponse(
      "Belum ada API key gateway. Isi OPENROUTER_API_KEY atau NINEROUTER_API_KEY di .env.local.",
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
    : readPromptCount(request.cookies.get(TRIAL_COOKIE)?.value, trialSecret);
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

  const requestedProvider = payload.provider ?? "openrouter";
  if (requestedProvider !== "openrouter" && requestedProvider !== "ninerouter") {
    return errorResponse("Mode gateway AI tidak valid.", 400);
  }
  const provider: ChatProvider = requestedProvider;
  const gatewayName = provider === "ninerouter" ? "NineRouter" : "OpenRouter";
  const apiKey =
    provider === "ninerouter" ? ninerouterApiKey : openRouterApiKey;
  const baseUrl =
    provider === "ninerouter"
      ? process.env.NINEROUTER_BASE_URL?.trim()
      : process.env.OPENROUTER_BASE_URL?.trim() || DEFAULT_OPENROUTER_BASE_URL;
  const model =
    provider === "ninerouter"
      ? process.env.NINEROUTER_MODEL?.trim()
      : process.env.OPENROUTER_MODEL?.trim() || "openrouter/free";

  if (!apiKey || !baseUrl || !model) {
    const configMessage =
      provider === "ninerouter"
        ? "NineRouter belum dikonfigurasi. Isi NINEROUTER_BASE_URL, NINEROUTER_API_KEY, dan NINEROUTER_MODEL di .env.local."
        : "OpenRouter belum dikonfigurasi. Isi OPENROUTER_API_KEY di .env.local.";
    return errorResponse(configMessage, 503);
  }

  let gatewayResponse: Response;
  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    };
    if (provider === "openrouter") {
      headers["HTTP-Referer"] = new URL(request.url).origin;
      headers["X-OpenRouter-Title"] = "BrekVerse AI";
    }

    gatewayResponse = await fetch(
      `${baseUrl.replace(/\/+$/, "")}/chat/completions`,
      {
      method: "POST",
      headers,
      body: JSON.stringify({
        model,
        messages,
        max_tokens: 1_000,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(45_000),
      },
    );
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return errorResponse(`${gatewayName} terlalu lama merespons. Coba lagi.`, 504);
    }
    return errorResponse(`Tidak dapat menghubungi ${gatewayName}. Coba lagi.`, 502);
  }

  if (!gatewayResponse.ok) {
    if (gatewayResponse.status === 401 || gatewayResponse.status === 403) {
      return errorResponse(`API key ${gatewayName} tidak valid atau tidak diizinkan.`, 502);
    }
    if (gatewayResponse.status === 402) {
      return errorResponse(`Saldo atau batas penggunaan ${gatewayName} tidak mencukupi.`, 502);
    }
    if (gatewayResponse.status === 404) {
      return errorResponse(`Model ${gatewayName} tidak tersedia untuk akun ini.`, 502);
    }
    if (gatewayResponse.status === 429) {
      return errorResponse(`Batas permintaan ${gatewayName} tercapai. Coba lagi nanti.`, 429);
    }
    return errorResponse(`${gatewayName} gagal memproses pesan. Coba lagi.`, 502);
  }

  let result: unknown;
  try {
    result = await gatewayResponse.json();
  } catch {
    return errorResponse(`${gatewayName} mengirim respons yang tidak valid.`, 502);
  }

  if (!isRecord(result) || !Array.isArray(result.choices)) {
    return errorResponse(`${gatewayName} tidak mengirim jawaban yang valid.`, 502);
  }

  const firstChoice = result.choices[0];
  if (!isRecord(firstChoice) || !isRecord(firstChoice.message)) {
    return errorResponse(`${gatewayName} tidak mengirim jawaban yang valid.`, 502);
  }

  const reply = firstChoice.message.content;
  if (typeof reply !== "string" || !reply.trim()) {
    return errorResponse(`${gatewayName} tidak mengirim jawaban teks.`, 502);
  }

  const nextCount = promptCount + 1;
  const remainingFreePrompts = userIsAuthenticated
    ? null
    : FREE_PROMPT_LIMIT - nextCount;
  const response = NextResponse.json({ reply, remainingFreePrompts });

  if (!userIsAuthenticated) {
    response.cookies.set(
      TRIAL_COOKIE,
      createPromptCountCookie(nextCount, trialSecret),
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
