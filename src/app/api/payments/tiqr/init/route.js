import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { requireProfile } from "@/libs/supabase/server";
import { computeTestAmountInPaise, findOverlappingRegistration } from "@/libs/supabase/testAccess";
import {
  TIQR_SHORT_URL,
  TIQR_EVENT_URL,
  getTiqrCheckoutUrl,
  getTiqrTicketForPack,
} from "@/data/tiqr";

export async function POST(req) {
  try {
    const { profile, response: authResponse } = await requireProfile();
    if (authResponse) return authResponse;

    const { test } = await req.json();
    const amountInPaise = computeTestAmountInPaise(test);
    if (!amountInPaise) {
      return NextResponse.json(
        { message: "Invalid test package selected." },
        { status: 400 }
      );
    }

    const existingReg = await findOverlappingRegistration(profile.id, test);
    if (existingReg) {
      return NextResponse.json(
        {
          alreadyCompleted: true,
          message: "You are already enrolled in this test package.",
          registration: existingReg,
        },
        { status: 200 }
      );
    }

    const idx = String(test).indexOf(", ");
    const packPart = idx !== -1 ? String(test).slice(idx + 2).trim() : "";
    const ticket = getTiqrTicketForPack(packPart);
    const checkoutUrl = getTiqrCheckoutUrl(packPart);
    const amountInRupees = amountInPaise / 100;

    const supabase = getSupabaseAdmin();

    // Reuse an existing tiqr_initiated or verification_pending payment row for this exact user + test
    const { data: existingRows, error: findErr } = await supabase
      .from("payments")
      .select("id, orderId, paymentId, status, amount, test, createdAt, razorpayResponse")
      .eq("user", profile.id)
      .eq("test", test)
      .in("status", ["verification_pending", "tiqr_initiated"])
      .order("createdAt", { ascending: false })
      .limit(1);

    if (findErr) throw findErr;

    const existing = existingRows?.[0] || null;
    if (existing) {
      return NextResponse.json(
        {
          orderId: existing.orderId,
          status: existing.status,
          tiqrReference: existing.paymentId || null,
          amount: amountInRupees,
          checkoutUrl,
          shortUrl: TIQR_SHORT_URL,
          eventUrl: TIQR_EVENT_URL,
          ticketName: ticket?.name || packPart,
        },
        { status: 200 }
      );
    }

    const orderId = `TIQR-${Date.now()}-${String(profile.id).slice(0, 6).toUpperCase()}`;
    const receipt = `TIQR-${Date.now()}`.slice(0, 40);

    const { error: insertErr } = await supabase.from("payments").insert({
      amount: amountInRupees,
      updatedTime: new Date().toISOString(),
      receipt,
      orderId,
      status: "tiqr_initiated",
      razorpayResponse: {
        gateway: "tiqr_events",
        ticketId: ticket?.ticketId || null,
        ticketName: ticket?.name || packPart,
        checkoutUrl,
        candidateEmail: profile.email,
        candidateName: profile.name,
        candidateMobile: profile.mobile,
        candidateBranch: profile.branch,
      },
      user: profile.id,
      test,
    });

    if (insertErr) throw insertErr;

    return NextResponse.json(
      {
        orderId,
        status: "tiqr_initiated",
        tiqrReference: null,
        amount: amountInRupees,
        checkoutUrl,
        shortUrl: TIQR_SHORT_URL,
        eventUrl: TIQR_EVENT_URL,
        ticketName: ticket?.name || packPart,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error initializing TiQr Events checkout:", error);
    return NextResponse.json(
      { message: "Could not initialize TiQr Events checkout.", error: error.message },
      { status: 500 }
    );
  }
}
