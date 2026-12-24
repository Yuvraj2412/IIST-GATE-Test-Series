import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { requireProfile } from "@/libs/supabase/server";
import { computeTestAmountInPaise, findOverlappingRegistration } from "@/libs/supabase/testAccess";
import { getTiqrTicketForPack } from "@/data/tiqr";
import {
  DOUBLE_PAY_GUARD_MS,
  createTiqrParticipantBooking,
  extractPackFromTestString,
  reconcileTiqrBookingsForUser,
} from "@/libs/tiqr";

export async function POST(req) {
  try {
    const { profile, response: authResponse } = await requireProfile();
    if (authResponse) return authResponse;

    const { test, forceNew = false } = await req.json();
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

    // 1. Reconcile any existing TiQr booking first (also checks 5-minute Double-Pay Guard!)
    const reconcileResult = await reconcileTiqrBookingsForUser(profile, test);
    if (reconcileResult.recovered) {
      return NextResponse.json(
        {
          alreadyCompleted: true,
          message:
            reconcileResult.message ||
            "Your previous TiQr payment was already confirmed and your pack is active!",
          registration: reconcileResult.registration,
        },
        { status: 200 }
      );
    }

    // 2. 5-Min Double-Pay Guard: reuse active pending Easebuzz payment session if still within 5 mins
    if (!forceNew && reconcileResult.activeSession?.paymentUrl) {
      return NextResponse.json(
        {
          reusedGuardSession: true,
          ...reconcileResult.activeSession,
          amount: amountInPaise / 100,
        },
        { status: 200 }
      );
    }

    const packPart = extractPackFromTestString(test);
    const ticket = getTiqrTicketForPack(packPart);
    if (!ticket?.ticketId) {
      return NextResponse.json(
        { message: "TiQr Events ticket mapping not found for selected pack." },
        { status: 400 }
      );
    }

    // 3. Create fresh prefilled booking via TiQr Booking API -> direct Easebuzz hosted checkout URL
    const booking = await createTiqrParticipantBooking({
      ticketId: ticket.ticketId,
      profile,
    });

    const amountInRupees = amountInPaise / 100;
    const nowMs = Date.now();
    const guardExpiresAtMs = nowMs + DOUBLE_PAY_GUARD_MS;
    const guardExpiresAt = new Date(guardExpiresAtMs).toISOString();

    const supabase = getSupabaseAdmin();
    const orderId = booking.tiqrBookingId || `TIQR-${nowMs}`;

    const { error: insertErr } = await supabase.from("payments").insert({
      amount: amountInRupees,
      updatedTime: new Date(nowMs).toISOString(),
      receipt: String(orderId).slice(0, 40),
      orderId,
      paymentId: booking.providerOrderId || booking.bookingUid,
      status: "created",
      razorpayResponse: {
        gateway: "tiqr_events",
        subStatus: "tiqr_initiated",
        paymentGateway: booking.paymentGateway,
        ticketId: ticket.ticketId,
        ticketName: ticket.name,
        bookingUid: booking.bookingUid,
        bookingNumericId: booking.bookingNumericId,
        tiqrBookingId: booking.tiqrBookingId,
        providerOrderId: booking.providerOrderId,
        paymentUrl: booking.paymentUrl,
        totalInRupees: booking.totalInRupees || amountInRupees,
        platformFeeInRupees: booking.platformFeeInRupees || 0,
        guardExpiresAtMs,
        guardExpiresAt,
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
        reusedGuardSession: false,
        orderId,
        bookingUid: booking.bookingUid,
        tiqrBookingId: booking.tiqrBookingId,
        providerOrderId: booking.providerOrderId,
        paymentUrl: booking.paymentUrl,
        paymentGateway: booking.paymentGateway,
        amount: amountInRupees,
        totalInRupees: booking.totalInRupees || amountInRupees,
        platformFeeInRupees: booking.platformFeeInRupees || 0,
        guardExpiresAt,
        remainingSeconds: Math.ceil(DOUBLE_PAY_GUARD_MS / 1000),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error initializing TiQr Booking API checkout:", error);
    return NextResponse.json(
      {
        message:
          error.message || "Could not connect to TiQr Events payment portal. Please try again.",
      },
      { status: error.status || 500 }
    );
  }
}
