import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";

/** Supabase client bound to the request cookies (publishable key, acts as the signed-in user). */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a context where cookies are read-only; middleware refreshes them.
          }
        },
      },
    }
  );
}

/**
 * Returns the verified Supabase auth user for this request, or null.
 * Uses local JWKS cryptographic verification (`getClaims`) first (~1ms, zero network hop),
 * falling back to `getUser()` only if needed.
 */
export async function getAuthUser() {
  const supabase = await createSupabaseServerClient();

  try {
    const { data, error } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (!error && claims?.sub) {
      return {
        id: claims.sub,
        email: claims.email || "",
        user_metadata: claims.user_metadata || {},
        app_metadata: claims.app_metadata || {},
      };
    }
  } catch {
    // Fall through to getUser()
  }

  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return null;
  return data.user;
}

const DEFAULT_ADMIN_EMAILS = [
  "igts.dhanak@gmail.com",
  "igts.dhanakiist@gmail.com",
  "dhanakwebd27@gmail.com",
];

export function isConfiguredAdminEmail(email) {
  const clean = String(email || "").trim().toLowerCase();
  if (!clean) return false;
  const envList = String(process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return DEFAULT_ADMIN_EMAILS.includes(clean) || envList.includes(clean);
}

/** Returns the `public.users` profile row for an auth uid, or null. */
export async function getProfileByAuthId(authUid) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("userId", authUid)
    .maybeSingle();
  if (error) throw error;

  if (data && data.role === "user" && isConfiguredAdminEmail(data.email)) {
    const { data: promoted } = await supabase
      .from("users")
      .update({ role: "admin" })
      .eq("id", data.id)
      .select("*")
      .maybeSingle();
    if (promoted) return promoted;
    return { ...data, role: "admin" };
  }

  return data;
}

/**
 * Ensures the request has a signed-in user with a profile.
 * Returns { authUser, profile } on success, or { response } with an error response.
 */
export async function requireProfile({ roles } = {}) {
  const authUser = await getAuthUser();
  if (!authUser) {
    return {
      response: NextResponse.json(
        { error: "Not authenticated", msg: "Not Authenticated" },
        { status: 401 }
      ),
    };
  }
  const profile = await getProfileByAuthId(authUser.id);
  if (!profile) {
    return {
      response: NextResponse.json(
        { error: "User profile not found", msg: "No user found" },
        { status: 403 }
      ),
    };
  }
  if (roles && !roles.includes(profile.role)) {
    return {
      response: NextResponse.json(
        { error: "Forbidden", msg: "Forbidden" },
        { status: 403 }
      ),
    };
  }
  return { authUser, profile };
}

export const ADMIN_ROLES = ["testAdmin", "admin"];
