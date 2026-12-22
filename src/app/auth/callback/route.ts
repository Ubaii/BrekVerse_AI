import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const allowedNextPaths = new Set([
  "/",
  "/chat",
  "/dashboard",
  "/tasks",
  "/notes",
  "/calendar",
  "/integrations",
  "/settings",
  "/auth/verify-email",
  "/auth/reset-password",
]);

function safeNextPath(value: string | null): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/";
  }
  return allowedNextPaths.has(value) ? value : "/";
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const nextPath = searchParams.get("next");

  if (!code) {
    return NextResponse.redirect(
      new URL("/auth/sign-in?error=auth_callback", request.url),
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      new URL("/auth/sign-in?error=auth_callback", request.url),
    );
  }

  const destination = safeNextPath(nextPath);
  return NextResponse.redirect(new URL(destination, request.url));
}
