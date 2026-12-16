import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const allowedNextPaths = new Set([
  "/auth/verify-email",
  "/auth/reset-password",
]);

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

  const destination =
    nextPath && allowedNextPaths.has(nextPath) ? nextPath : "/";
  return NextResponse.redirect(new URL(destination, request.url));
}
