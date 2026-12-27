import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

// Refreshes Supabase auth cookies only when a Supabase session cookie is present.
// Public/guest requests skip Supabase completely (<1ms) and /api/* routes verify cookies directly.
export async function middleware(request) {
  const hasSupabaseSessionCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));

  if (!hasSupabaseSessionCookie) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Fast local JWKS JWT validation (automatically refreshes expired tokens via cookies)
  await supabase.auth.getClaims();

  return response;
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|_vercel/|favicon.ico|sitemap\\.xml|robots\\.txt|fonts/|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ttf|ico|xml|txt)$).*)",
  ],
};
