import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { requireProfile } from "@/libs/supabase/server";
import { findOverlappingRegistration } from "@/libs/supabase/testAccess";

export async function POST(req) {
  try {
    const { profile, response: authResponse } = await requireProfile();
    if (authResponse) return authResponse;

    let test = null;
    try {
      const body = await req.json();
      test = body?.test || null;
    } catch {
      test = null;
    }

    if (test) {
      const existingReg = await findOverlappingRegistration(profile.id, test);
      if (existingReg) {
        return NextResponse.json(
          {
            recovered: true,
            registration: existingReg,
            message: "Your TiQr Events enrollment is verified and active!",
          },
          { status: 200 }
        );
      }

      const supabase = getSupabaseAdmin();
      const { data: pendingRows } = await supabase
        .from("payments")
        .select("id, orderId, paymentId, status, updatedTime")
        .eq("user", profile.id)
        .eq("test", test)
        .eq("status", "verification_pending")
        .order("createdAt", { ascending: false })
        .limit(1);

      if (pendingRows?.[0]) {
        return NextResponse.json(
          {
            recovered: false,
            pendingVerification: true,
            claim: pendingRows[0],
            message:
              "Your TiQr booking reference is queued for organizer verification and will activate shortly.",
          },
          { status: 200 }
        );
      }
    }

    return NextResponse.json(
      {
        recovered: false,
        pendingVerification: false,
        message:
          "No activated TiQr ticket found for this package yet. Submit your TiQr Booking / Ticket ID below after completing checkout.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error checking TiQr payment status:", error);
    return NextResponse.json(
      { recovered: false, message: "Could not check enrollment status right now." },
      { status: 500 }
    );
  }
}
