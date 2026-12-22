import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { NextRequest } from "next/server";

type ChatMessage = {
  role: "user" | "assistant" | "system";
  content: string;
};

const MAX_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 8_000;
const MAX_TOTAL_LENGTH = 24_000;
const MAX_BODY_BYTES = 32_000;
const FREE_PROMPT_LIMIT = 10;
const GUEST_SIGN_IN_NUDGE_EVERY = 3;
const TRIAL_COOKIE = "brekverse-chat-trial";
const DEFAULT_OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

type ChatProvider = "openrouter" | "ninerouter";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function decodeFirstJsonObject(raw: string): unknown {
  const stripped = raw.trim();
  if (!stripped) return null;
  try {
    return JSON.parse(stripped);
  } catch {
    let depth = 0;
    let inString = false;
    let escaped = false;
    const start = stripped.indexOf("{");
    if (start < 0) throw new Error("Respons gateway bukan JSON.");

    for (let index = start; index < stripped.length; index += 1) {
      const character = stripped[index];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (character === "\\") {
          escaped = true;
        } else if (character === '"') {
          inString = false;
        }
        continue;
      }
      if (character === '"') {
        inString = true;
      } else if (character === "{") {
        depth += 1;
      } else if (character === "}") {
        depth -= 1;
        if (depth === 0) return JSON.parse(stripped.slice(start, index + 1));
      }
    }
    throw new Error("Objek JSON gateway tidak lengkap.");
  }
}

function getOpenRouterApiKey(): string {
  return (
    process.env.OPENROUTER_API_KEY?.trim() ||
    process.env["API-KEY-OPENROUTER"]?.trim() ||
    ""
  );
}

export async function GET(request: NextRequest) {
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
  const trialSecret =
    process.env.CHAT_TRIAL_SECRET?.trim() ||
    openRouterApiKey ||
    process.env.NINEROUTER_API_KEY?.trim() ||
    "";
  const usedPrompts = trialSecret
    ? readPromptCount(request.cookies.get(TRIAL_COOKIE)?.value, trialSecret)
    : 0;

  return NextResponse.json(
    {
      openrouterAvailable,
      ninerouterAvailable,
      ninerouterModel,
      freePromptLimit: FREE_PROMPT_LIMIT,
      remainingFreePrompts: trialSecret
        ? Math.max(0, FREE_PROMPT_LIMIT - usedPrompts)
        : null,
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
  if (!/^\d{1,2}$/.test(countValue ?? "") || !signature) return 0;
  const count = Number(countValue);
  if (!Number.isInteger(count) || count < 0 || count > FREE_PROMPT_LIMIT) {
    return 0;
  }

  const expected = createHmac("sha256", secret)
    .update(`brekverse-chat-trial:${countValue}`)
    .digest();
  const supplied = Buffer.from(signature, "base64url");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return 0;
  }

  return count;
}

function createPromptCountCookie(count: number, secret: string): string {
  const signature = createHmac("sha256", secret)
    .update(`brekverse-chat-trial:${count}`)
    .digest("base64url");
  return `${count}.${signature}`;
}

type RequestedProvider = "auto" | ChatProvider;

type ProviderCandidate = {
  provider: ChatProvider;
  name: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  origin: string;
};

type GatewayFailure = {
  status: number;
  message: string;
};

type GatewayAttempt =
  | { ok: true; reply: string }
  | { ok: false; failure: GatewayFailure };

function buildProviderCandidates(
  requested: RequestedProvider,
  requestUrl: string,
  openRouterApiKey: string,
  ninerouterApiKey: string,
): ProviderCandidate[] {
  const openRouter: ProviderCandidate | null = openRouterApiKey
    ? {
        provider: "openrouter",
        name: "OpenRouter",
        apiKey: openRouterApiKey,
        baseUrl:
          process.env.OPENROUTER_BASE_URL?.trim() ||
          DEFAULT_OPENROUTER_BASE_URL,
        model: process.env.OPENROUTER_MODEL?.trim() || "openrouter/free",
        origin: new URL(requestUrl).origin,
      }
    : null;
  const nineRouterBaseUrl = process.env.NINEROUTER_BASE_URL?.trim() || "";
  const nineRouterModel = process.env.NINEROUTER_MODEL?.trim() || "";
  const nineRouter: ProviderCandidate | null =
    ninerouterApiKey && nineRouterBaseUrl && nineRouterModel
      ? {
          provider: "ninerouter",
          name: "NineRouter",
          apiKey: ninerouterApiKey,
          baseUrl: nineRouterBaseUrl,
          model: nineRouterModel,
          origin: new URL(requestUrl).origin,
        }
      : null;

  // Mode auto mengikuti prioritas backend: NineRouter lebih dulu, OpenRouter
  // sebagai cadangan. Memakai OpenRouter lebih dulu membuat jawaban tamu
  // menunggu belasan detik ketika model gratis mengembalikan konten kosong.
  const primary: ChatProvider =
    requested === "openrouter"
      ? "openrouter"
      : requested === "ninerouter"
        ? "ninerouter"
        : nineRouter
          ? "ninerouter"
          : "openrouter";
  const order: ChatProvider[] =
    primary === "openrouter"
      ? ["openrouter", "ninerouter"]
      : ["ninerouter", "openrouter"];
  const byProvider: Record<ChatProvider, ProviderCandidate | null> = {
    openrouter: openRouter,
    ninerouter: nineRouter,
  };
  return order
    .map((provider) => byProvider[provider])
    .filter((candidate): candidate is ProviderCandidate => candidate !== null);
}

function mapGatewayStatusFailure(
  status: number,
  gatewayName: string,
): GatewayFailure {
  if (status === 401 || status === 403) {
    return {
      status: 502,
      message: `API key ${gatewayName} tidak valid atau tidak diizinkan.`,
    };
  }
  if (status === 402) {
    return {
      status: 502,
      message: `Saldo atau batas penggunaan ${gatewayName} tidak mencukupi.`,
    };
  }
  if (status === 404) {
    return {
      status: 502,
      message: `Model ${gatewayName} tidak tersedia untuk akun ini.`,
    };
  }
  if (status === 429) {
    return {
      status: 429,
      message: `Batas permintaan ${gatewayName} tercapai. Coba lagi nanti.`,
    };
  }
  return {
    status: 502,
    message: `${gatewayName} gagal memproses pesan. Coba lagi.`,
  };
}

async function requestGateway(
  candidate: ProviderCandidate,
  messages: ChatMessage[],
  maxTokens = 1_000,
): Promise<GatewayAttempt> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${candidate.apiKey}`,
    "Content-Type": "application/json",
  };
  if (candidate.provider === "openrouter") {
    headers["HTTP-Referer"] = candidate.origin;
    headers["X-OpenRouter-Title"] = "BrekVerse AI";
  }

  let gatewayResponse: Response;
  try {
    gatewayResponse = await fetch(
      `${candidate.baseUrl.replace(/\/+$/, "")}/chat/completions`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: candidate.model,
          messages,
          max_tokens: maxTokens,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(25_000),
      },
    );
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return {
        ok: false,
        failure: {
          status: 504,
          message: `${candidate.name} terlalu lama merespons. Coba lagi.`,
        },
      };
    }
    return {
      ok: false,
      failure: {
        status: 502,
        message: `Tidak dapat menghubungi ${candidate.name}. Coba lagi.`,
      },
    };
  }

  if (!gatewayResponse.ok) {
    return {
      ok: false,
      failure: mapGatewayStatusFailure(
        gatewayResponse.status,
        candidate.name,
      ),
    };
  }

  let result: unknown;
  try {
    result = decodeFirstJsonObject(await gatewayResponse.text());
  } catch {
    return {
      ok: false,
      failure: {
        status: 502,
        message: `${candidate.name} mengirim respons yang tidak valid.`,
      },
    };
  }

  if (!isRecord(result) || !Array.isArray(result.choices)) {
    return {
      ok: false,
      failure: {
        status: 502,
        message: `${candidate.name} tidak mengirim jawaban yang valid.`,
      },
    };
  }

  const firstChoice = result.choices[0];
  if (!isRecord(firstChoice) || !isRecord(firstChoice.message)) {
    return {
      ok: false,
      failure: {
        status: 502,
        message: `${candidate.name} tidak mengirim jawaban yang valid.`,
      },
    };
  }

  const reply = firstChoice.message.content;
  if (typeof reply !== "string" || !reply.trim()) {
    return {
      ok: false,
      failure: {
        status: 502,
        message: `${candidate.name} tidak mengirim jawaban teks.`,
      },
    };
  }
  return { ok: true, reply };
}

function firstHeaderValue(value: string | null): string | null {
  const first = value?.split(",")[0]?.trim();
  return first ? first : null;
}

/**
 * Kumpulan origin yang sah untuk request ini. `request.url` bisa memakai host
 * internal (localhost) saat aplikasi diakses dari HP lewat IP LAN, tunnel,
 * atau reverse proxy, sehingga Host dan header `x-forwarded-*` ikut dipakai.
 */
function allowedRequestOrigins(request: NextRequest): Set<string> {
  const allowed = new Set<string>();
  const add = (protocol: string | null, host: string | null) => {
    if (!protocol || !host) return;
    const scheme = protocol.replace(/:+$/, "").toLowerCase();
    if (scheme !== "http" && scheme !== "https") return;
    try {
      allowed.add(new URL(`${scheme}://${host}`).origin.toLowerCase());
    } catch {
      // Host tidak valid: abaikan.
    }
  };

  const forwardedProto = firstHeaderValue(
    request.headers.get("x-forwarded-proto"),
  );
  const forwardedHost = firstHeaderValue(
    request.headers.get("x-forwarded-host"),
  );
  const host = firstHeaderValue(request.headers.get("host"));

  let urlHost: string | null = null;
  let urlProtocol: string | null = null;
  try {
    const url = new URL(request.url);
    urlHost = url.host;
    urlProtocol = url.protocol;
  } catch {
    urlHost = null;
  }

  add(forwardedProto, forwardedHost);
  add(forwardedProto ?? urlProtocol, host);
  add(urlProtocol, host);
  add(urlProtocol, urlHost);

  // Origin tambahan untuk akses lewat tunnel/proxy yang tidak meneruskan host.
  const configured = process.env.CHAT_ALLOWED_ORIGINS?.split(",") ?? [];
  for (const entry of configured) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    try {
      allowed.add(new URL(trimmed).origin.toLowerCase());
    } catch {
      // Abaikan entri yang bukan URL.
    }
  }

  return allowed;
}

function isSameOriginRequest(request: NextRequest): boolean {
  // Header ini tidak bisa dipalsukan dari JavaScript halaman.
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return false;
  if (fetchSite === "same-origin") return true;

  const origin = request.headers.get("origin");
  // Webview/aplikasi seluler kadang tidak mengirim Origin atau mengirim "null".
  if (!origin || origin === "null") return true;

  let originValue: string;
  try {
    originValue = new URL(origin).origin.toLowerCase();
  } catch {
    return false;
  }
  return allowedRequestOrigins(request).has(originValue);
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return errorResponse("Permintaan terlalu besar.", 413);
  }

  if (!isSameOriginRequest(request)) {
    return errorResponse("Permintaan tidak diizinkan.", 403);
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
      `Batas ${FREE_PROMPT_LIMIT} prompt gratis sudah habis. Masuk untuk melanjutkan.`,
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

  const requestedProvider = payload.provider ?? "auto";
  if (
    requestedProvider !== "auto" &&
    requestedProvider !== "openrouter" &&
    requestedProvider !== "ninerouter"
  ) {
    return errorResponse("Mode gateway AI tidak valid.", 400);
  }

  const requestedMode = payload.mode ?? "text";
  if (requestedMode !== "text" && requestedMode !== "voice") {
    return errorResponse("Mode percakapan tidak valid.", 400);
  }
  const isVoiceMode = requestedMode === "voice";
  const voiceLanguage = payload.language === "en" ? "en" : "id";

  const candidates = buildProviderCandidates(
    requestedProvider,
    request.url,
    openRouterApiKey,
    ninerouterApiKey,
  );
  if (candidates.length === 0) {
    return errorResponse(
      "Gateway AI belum dikonfigurasi. Isi OPENROUTER_API_KEY atau variabel NINEROUTER_* di server.",
      503,
    );
  }

  // Mode suara memakai jawaban pendek agar lebih cepat dibacakan dan tidak
  // bertele-tele; riwayat yang dikirim klien juga sudah dipangkas.
  const gatewayMessages: ChatMessage[] = isVoiceMode
    ? [
        {
          role: "system",
          content:
            voiceLanguage === "en"
              ? "You are Brexa, the BrekVerse AI voice assistant. Reply in English with at most 3 short sentences of plain text suitable for text-to-speech. Do not use markdown, bullet lists, or headings. Never claim features that are not available; if you are unsure, say so briefly."
              : "Kamu adalah Brexa, asisten suara BrekVerse AI. Jawab dalam Bahasa Indonesia yang luwes dengan maksimal 3 kalimat pendek berisi teks polos yang nyaman dibacakan suara. Jangan memakai markdown, daftar bernomor, atau judul. Jangan mengklaim fitur yang belum tersedia; jika ragu, katakan singkat.",
        },
        ...messages,
      ]
    : messages;

  let lastFailure: GatewayFailure | null = null;
  let reply: string | null = null;
  let usedProvider: ChatProvider | null = null;
  for (const candidate of candidates) {
    const attempt = await requestGateway(
      candidate,
      gatewayMessages,
      isVoiceMode ? 320 : 1_000,
    );
    if (attempt.ok) {
      reply = attempt.reply;
      usedProvider = candidate.provider;
      break;
    }
    lastFailure = attempt.failure;
  }

  if (reply === null || usedProvider === null) {
    const failure = lastFailure ?? {
      status: 502,
      message: "Gateway AI gagal memproses pesan. Coba lagi.",
    };
    const fallbackNote =
      candidates.length > 1
        ? " Semua gateway AI yang dikonfigurasi gagal menjawab."
        : "";
    return errorResponse(`${failure.message}${fallbackNote}`, failure.status);
  }

  const nextCount = promptCount + 1;
  const remainingFreePrompts = userIsAuthenticated
    ? null
    : FREE_PROMPT_LIMIT - nextCount;
  const shouldSuggestSignIn =
    !userIsAuthenticated &&
    nextCount % GUEST_SIGN_IN_NUDGE_EVERY === 0 &&
    nextCount < FREE_PROMPT_LIMIT;
  const response = NextResponse.json({
    reply,
    remainingFreePrompts,
    shouldSuggestSignIn,
    provider: usedProvider,
  });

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
