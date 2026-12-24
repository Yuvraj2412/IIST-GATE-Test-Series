import { NextResponse } from "next/server";
import { requireProfile } from "@/libs/supabase/server";
import { reconcileTiqrBookingsForUser } from "@/libs/tiqr";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function POST(req) {
  try {
    const { profile, response: authResponse } = await requireProfile();
    if (authResponse) return authResponse;

    let test = null;
    let activeBookingUid = null;
    try {
      const body = await req.json();
      test = body?.test || null;
      activeBookingUid = body?.activeBookingUid || null;
    } catch {
      test = null;
    }

    const result = await reconcileTiqrBookingsForUser(profile, test, { activeBookingUid });
    return NextResponse.json(result, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error("Error reconciling TiQr booking status:", error);
    return NextResponse.json(
      { recovered: false, message: "Could not verify payment status right now." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
