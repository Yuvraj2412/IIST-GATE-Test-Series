import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/libs/supabase/server";

function resolveSafeNext(rawNext) {
  if (!rawNext) return "/dashboard";
  let value = rawNext;
  if (value.startsWith("%2F") || value.startsWith("%2f")) {
    try {
      value = decodeURIComponent(value);
    } catch {
      return "/dashboard";
    }
  }
  if (!value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}

// OAuth (Google) and custom SMTP password-recovery links land here with `code` or `token_hash`.
// We exchange/verify it for a session (stored in cookies) and continue to `next`.
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const cookieStore = await cookies();
  const next = resolveSafeNext(
    searchParams.get("next") || cookieStore.get("igts_oauth_next")?.value
  );

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(`${origin}${next}`);
      response.cookies.delete("igts_oauth_next");
      return response;
    }
    console.error("Auth callback error:", error.message);
  }

  if (tokenHash && type) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    if (!error) {
      const response = NextResponse.redirect(`${origin}${next}`);
      response.cookies.delete("igts_oauth_next");
      return response;
    }
    console.error("Auth OTP verification error:", error.message);
  }

  const errorDescription = searchParams.get("error_description") || "Authentication failed";
  const failResponse = NextResponse.redirect(
    `${origin}/sign-in?authError=${encodeURIComponent(errorDescription)}`
  );
  failResponse.cookies.delete("igts_oauth_next");
  return failResponse;
}
