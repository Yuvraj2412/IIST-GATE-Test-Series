import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { computeTestAmountInPaise, findOverlappingRegistration } from "@/libs/supabase/testAccess";
import { finalizeVerifiedOrderRegistration } from "@/libs/razorpay";
import {
  parsePackFromTiqrTicket,
  resolveCanonicalTestTitle,
  BRANCH_CODE_TO_TITLE,
} from "@/data/tiqr";

function timingSafeCompare(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  return bufA.length > 0 && bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req) {
  try {
    const tiqrSecret = (process.env.TIQR_WEBHOOK_SECRET || "").trim();
    if (!tiqrSecret) {
      return NextResponse.json(
        { message: "TIQR_WEBHOOK_SECRET is not configured." },
        { status: 503 }
      );
    }

    const rawBody = await req.text();
    const headerSecret =
      req.headers.get("x-tiqr-secret") ||
      (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const signatureHeader = req.headers.get("x-tiqr-signature") || "";
    const expectedHmac = crypto
      .createHmac("sha256", tiqrSecret)
      .update(rawBody)
      .digest("hex");

    const authorized =
      timingSafeCompare(headerSecret, tiqrSecret) ||
      timingSafeCompare(signatureHeader, expectedHmac);

    if (!authorized) {
      return NextResponse.json({ message: "Unauthorized TiQr webhook." }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const data = payload?.data || payload?.booking || payload?.ticket || payload;
    const email = String(
      data?.email || data?.attendee_email || data?.buyer_email || ""
    )
      .trim()
      .toLowerCase();
    const rawTicket =
      data?.ticket_type || data?.ticket_name || data?.ticket?.type || data?.ticket_id || "";
    const rawBranch = data?.branch || data?.stream || "";
    const bookingId = String(
      data?.booking_id || data?.ticket_code || data?.payment_id || data?.id || `tiqr_wh_${Date.now()}`
    ).trim();

    if (!email) {
      return NextResponse.json({ ok: true, skipped: "missing_email" }, { status: 200 });
    }

    const packLabel = parsePackFromTiqrTicket(rawTicket);
    if (!packLabel) {
      return NextResponse.json({ ok: true, skipped: "unrecognized_ticket" }, { status: 200 });
    }

    const supabase = getSupabaseAdmin();
    const { data: candidate } = await supabase
      .from("users")
      .select("*")
      .eq("email", email)
      .maybeSingle();

    if (!candidate) {
      return NextResponse.json({ ok: true, skipped: "profile_not_found" }, { status: 200 });
    }

    const { data: pendingRows } = await supabase
      .from("payments")
      .select("*")
      .eq("user", candidate.id)
      .in("status", ["verification_pending", "tiqr_initiated"])
      .order("createdAt", { ascending: false });

    const matchingPending = (pendingRows || []).find((p) =>
      String(p.test || "").endsWith(packLabel)
    );
    const pendingTitle = matchingPending
      ? String(matchingPending.test || "").split(", ")[0]
      : null;

    const streamTitle =
      resolveCanonicalTestTitle(rawBranch) ||
      pendingTitle ||
      BRANCH_CODE_TO_TITLE[candidate.branch] ||
      resolveCanonicalTestTitle(candidate.branch);

    if (!streamTitle) {
      return NextResponse.json({ ok: true, skipped: "branch_unresolved" }, { status: 200 });
    }

    const testString = `${streamTitle}, ${packLabel}`;
    const overlap = await findOverlappingRegistration(candidate.id, testString);
    if (overlap) {
      return NextResponse.json({ ok: true, skipped: "already_enrolled" }, { status: 200 });
    }

    const amountInPaise = computeTestAmountInPaise(testString) || 12000;
    let paymentRow = matchingPending;
    if (!paymentRow) {
      const { data: created, error: insErr } = await supabase
        .from("payments")
        .insert({
          amount: amountInPaise / 100,
          updatedTime: new Date().toISOString(),
          receipt: `TIQR-WH-${Date.now()}`.slice(0, 40),
          orderId: `TIQR-WH-${Date.now()}`,
          paymentId: bookingId,
          status: "verification_pending",
          razorpayResponse: { gateway: "tiqr_events_webhook", payload },
          user: candidate.id,
          test: testString,
        })
        .select("*")
        .single();
      if (insErr) throw insErr;
      paymentRow = created;
    }

    await finalizeVerifiedOrderRegistration({
      profile: candidate,
      payment: paymentRow,
      pid: bookingId,
      signature: "verified_via_tiqr_webhook",
      name: candidate.name,
      test: testString,
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("TiQr webhook processing error:", error);
    return NextResponse.json({ message: "Webhook processing failed." }, { status: 500 });
  }
}
