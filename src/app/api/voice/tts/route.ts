import { NextResponse, type NextRequest } from "next/server";

const MAX_TEXT_LENGTH = 2_000;
const MAX_REQUESTS_PER_MINUTE = 20;
const REQUEST_WINDOW_MS = 60_000;
const requestsByClient = new Map<string, { count: number; resetAt: number }>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSameOriginRequest(request: NextRequest): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return true;

  try {
    const originUrl = new URL(origin);
    if (originUrl.origin === new URL(request.url).origin) return true;
    return (process.env.CHAT_ALLOWED_ORIGINS?.split(",") ?? []).some(
      (allowed) => {
        try {
          return new URL(allowed.trim()).origin === originUrl.origin;
        } catch {
          return false;
        }
      },
    );
  } catch {
    return false;
  }
}

function isRateLimited(request: NextRequest): boolean {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const client = forwardedFor?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  for (const [key, value] of requestsByClient) {
    if (value.resetAt <= now) requestsByClient.delete(key);
  }

  const current = requestsByClient.get(client);
  if (!current || current.resetAt <= now) {
    requestsByClient.set(client, {
      count: 1,
      resetAt: now + REQUEST_WINDOW_MS,
    });
    return false;
  }
  if (current.count >= MAX_REQUESTS_PER_MINUTE) return true;
  current.count += 1;
  return false;
}

function escapeXml(text: string): string {
  return text.replace(/[<>&'"]/g, (character) => {
    switch (character) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case "'":
        return "&apos;";
      default:
        return "&quot;";
    }
  });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Permintaan tidak diizinkan." }, { status: 403 });
  }
  if (isRateLimited(request)) {
    return NextResponse.json(
      { error: "Batas permintaan suara tercapai. Coba lagi sebentar." },
      { status: 429 },
    );
  }

  const key = process.env.AZURE_SPEECH_KEY?.trim();
  const region = process.env.AZURE_SPEECH_REGION?.trim();
  if (!key || !region) {
    return NextResponse.json(
      {
        error:
          "Suara natural belum dikonfigurasi. Isi AZURE_SPEECH_KEY dan AZURE_SPEECH_REGION di .env.local.",
      },
      { status: 503 },
    );
  }
  if (!/^[a-z0-9-]+$/i.test(region)) {
    return NextResponse.json(
      { error: "Region Azure Speech tidak valid." },
      { status: 500 },
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > 8_000) {
    return NextResponse.json({ error: "Teks suara terlalu panjang." }, { status: 413 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Permintaan suara tidak valid." }, { status: 400 });
  }
  if (!isRecord(payload)) {
    return NextResponse.json({ error: "Permintaan suara tidak valid." }, { status: 400 });
  }

  const text = payload.text;
  const language = payload.language;
  if (
    typeof text !== "string" ||
    !text.trim() ||
    text.length > MAX_TEXT_LENGTH ||
    (language !== "id" && language !== "en")
  ) {
    return NextResponse.json({ error: "Teks atau bahasa suara tidak valid." }, { status: 400 });
  }

  const voice = language === "id" ? "id-ID-ArdiNeural" : "en-US-GuyNeural";
  const locale = language === "id" ? "id-ID" : "en-US";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const response = await fetch(
      `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
      {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": key,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
          "User-Agent": "BrekVerseAI",
        },
        body: `<speak version="1.0" xml:lang="${locale}"><voice name="${voice}">${escapeXml(text.trim())}</voice></speak>`,
        cache: "no-store",
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Azure Speech gagal membuat audio. Periksa credential dan region Azure." },
        { status: 502 },
      );
    }

    return new NextResponse(response.body, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Azure Speech tidak dapat dihubungi saat ini." },
      { status: 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
