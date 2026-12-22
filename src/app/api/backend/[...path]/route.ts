import type { NextRequest } from "next/server";

const UPSTREAM_BASE_URL = (
  process.env.BACKEND_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_BASE_URL?.trim() ||
  "http://localhost:8000"
).replace(/\/+$/, "");

const PROXY_TIMEOUT_MS = 120_000;

const FORWARDED_REQUEST_HEADERS = [
  "authorization",
  "content-type",
  "accept",
  "accept-language",
] as const;

const PASSED_RESPONSE_HEADERS = [
  "content-type",
  "content-disposition",
  "cache-control",
  "retry-after",
] as const;

type ProxyContext = {
  params: Promise<{ path: string[] }>;
};

function proxyError(message: string, status: number, code: string) {
  return Response.json({ detail: message, code }, { status });
}

async function proxyRequest(
  request: NextRequest,
  context: ProxyContext,
): Promise<Response> {
  const { path } = await context.params;
  if (!Array.isArray(path) || path.length === 0) {
    return proxyError("Path backend tidak valid.", 400, "invalid_path");
  }
  if (path.some((segment) => !segment || segment === "." || segment === "..")) {
    return proxyError("Path backend tidak valid.", 400, "invalid_path");
  }

  const targetUrl = `${UPSTREAM_BASE_URL}/${path
    .map((segment) => encodeURIComponent(segment))
    .join("/")}${request.nextUrl.search}`;

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const hasBody =
    request.method !== "GET" && request.method !== "HEAD";
  let body: ArrayBuffer | undefined;
  if (hasBody) {
    try {
      body = await request.arrayBuffer();
    } catch {
      return proxyError("Gagal membaca isi permintaan.", 400, "invalid_body");
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: hasBody && body && body.byteLength > 0 ? body : undefined,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(PROXY_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return proxyError(
        "Backend terlalu lama merespons. Coba lagi.",
        504,
        "backend_timeout",
      );
    }
    return proxyError(
      "Server backend belum dapat dihubungi. Jalankan FastAPI (npm run dev:backend) dan pastikan BACKEND_URL benar.",
      503,
      "backend_unreachable",
    );
  }

  const responseHeaders = new Headers();
  for (const name of PASSED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  responseHeaders.set("Cache-Control", "no-store");

  if (upstream.status === 204 || upstream.status === 304) {
    return new Response(null, {
      status: upstream.status,
      headers: responseHeaders,
    });
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
