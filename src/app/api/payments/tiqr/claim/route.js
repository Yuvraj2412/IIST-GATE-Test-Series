import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { requireProfile } from "@/libs/supabase/server";
import { computeTestAmountInPaise, findOverlappingRegistration } from "@/libs/supabase/testAccess";
import { getTiqrCheckoutUrl, getTiqrTicketForPack, TIQR_SHORT_URL } from "@/data/tiqr";
import { sendMail, getSupportEmail } from "@/libs/mail";

export async function GET(req) {
  try {
    const { profile, response: authResponse } = await requireProfile();
    if (authResponse) return authResponse;

    const { searchParams } = new URL(req.url);
    const test = searchParams.get("test") || "";
    if (!test) {
      return NextResponse.json({ claim: null }, { status: 200 });
    }

    const existingReg = await findOverlappingRegistration(profile.id, test);
    if (existingReg) {
      return NextResponse.json(
        { enrolled: true, registration: existingReg, claim: null },
        { status: 200 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: rows, error } = await supabase
      .from("payments")
      .select("id, orderId, paymentId, status, amount, test, updatedTime, createdAt, razorpayResponse")
      .eq("user", profile.id)
      .eq("test", test)
      .eq("status", "created")
      .order("createdAt", { ascending: false })
      .limit(1);

    if (error) throw error;

    const claimRow = rows?.[0]
      ? {
          ...rows[0],
          status: rows[0].razorpayResponse?.subStatus || rows[0].status,
        }
      : null;

    return NextResponse.json(
      { enrolled: false, claim: claimRow },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error checking TiQr claim status:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const { profile, response: authResponse } = await requireProfile();
    if (authResponse) return authResponse;

    const { test, tiqrReference, payerEmail } = await req.json();
    const cleanRef = String(tiqrReference || "").trim();

    if (!cleanRef || cleanRef.length < 4 || cleanRef.length > 80) {
      return NextResponse.json(
        { message: "Please enter a valid TiQr Booking / Ticket ID or UPI UTR reference." },
        { status: 400 }
      );
    }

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
          message: "Your enrollment is already active!",
          registration: existingReg,
        },
        { status: 200 }
      );
    }

    const supabase = getSupabaseAdmin();

    const { data: dupPayment } = await supabase
      .from("payments")
      .select("id, user, status")
      .eq("paymentId", cleanRef)
      .maybeSingle();

    if (dupPayment && (dupPayment.user !== profile.id || dupPayment.status === "paid")) {
      return NextResponse.json(
        { message: "This TiQr Ticket / Transaction ID has already been submitted." },
        { status: 409 }
      );
    }

    const idx = String(test).indexOf(", ");
    const packPart = idx !== -1 ? String(test).slice(idx + 2).trim() : "";
    const ticket = getTiqrTicketForPack(packPart);
    const amountInRupees = amountInPaise / 100;
    const nowIso = new Date().toISOString();

    const { data: existingRows, error: findErr } = await supabase
      .from("payments")
      .select("id, orderId, razorpayResponse")
      .eq("user", profile.id)
      .eq("test", test)
      .eq("status", "created")
      .order("createdAt", { ascending: false })
      .limit(1);

    if (findErr) throw findErr;

    const metaPayload = {
      gateway: "tiqr_events",
      subStatus: "verification_pending",
      ticketId: ticket?.ticketId || null,
      ticketName: ticket?.name || packPart,
      checkoutUrl: getTiqrCheckoutUrl(packPart),
      shortUrl: TIQR_SHORT_URL,
      tiqrReference: cleanRef,
      payerEmail: String(payerEmail || profile.email || "").trim().toLowerCase(),
      candidateEmail: profile.email,
      candidateName: profile.name,
      candidateMobile: profile.mobile,
      candidateBranch: profile.branch,
      submittedAt: nowIso,
    };

    let savedClaim = null;
    if (existingRows?.[0]) {
      const { data: updated, error: updErr } = await supabase
        .from("payments")
        .update({
          paymentId: cleanRef,
          status: "created",
          updatedTime: nowIso,
          razorpayResponse: {
            ...(existingRows[0].razorpayResponse || {}),
            ...metaPayload,
          },
        })
        .eq("id", existingRows[0].id)
        .select("id, orderId, paymentId, status, amount, test, updatedTime")
        .single();
      if (updErr) throw updErr;
      savedClaim = { ...updated, status: "verification_pending" };
    } else {
      const orderId = `TIQR-${Date.now()}-${String(profile.id).slice(0, 6).toUpperCase()}`;
      const { data: inserted, error: insErr } = await supabase
        .from("payments")
        .insert({
          amount: amountInRupees,
          updatedTime: nowIso,
          receipt: `TIQR-${Date.now()}`.slice(0, 40),
          orderId,
          paymentId: cleanRef,
          status: "created",
          razorpayResponse: metaPayload,
          user: profile.id,
          test,
        })
        .select("id, orderId, paymentId, status, amount, test, updatedTime")
        .single();
      if (insErr) throw insErr;
      savedClaim = { ...inserted, status: "verification_pending" };
    }

    try {
      const supportEmail = getSupportEmail();
      await sendMail({
        to: supportEmail,
        name: profile.name || "Candidate",
        replyTo: profile.email,
        subject: `[IGTS TiQr Claim] ${profile.name} · ${test} (${cleanRef})`,
        body: `
          <div style="font-family:Arial,sans-serif;max-width:560px;padding:20px;border:1px solid #e2e8f0;border-radius:12px;">
            <h2 style="margin:0 0 12px;color:#0f172a;">New TiQr Events Ticket Claim</h2>
            <p style="margin:4px 0;"><strong>Candidate:</strong> ${profile.name} (${profile.email})</p>
            <p style="margin:4px 0;"><strong>Mobile:</strong> +91 ${profile.mobile || "—"}</p>
            <p style="margin:4px 0;"><strong>Selected Package:</strong> ${test}</p>
            <p style="margin:4px 0;"><strong>Amount:</strong> ₹${amountInRupees}/-</p>
            <p style="margin:4px 0;"><strong>TiQr Booking / UTR Ref:</strong> <code>${cleanRef}</code></p>
            <p style="margin:14px 0 0;font-size:13px;color:#475569;">
              Open <a href="https://igts.dhanakiist.org/admin">IGTS Admin Console &rarr; TiQr Tickets</a> to verify and unlock in 1 click.
            </p>
          </div>
        `,
      });
    } catch {
      // Non-fatal if SMTP is not yet configured
    }

    return NextResponse.json(
      {
        success: true,
        message: "TiQr booking reference submitted! Your pack will unlock automatically upon verification.",
        claim: savedClaim,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error submitting TiQr ticket claim:", error);
    return NextResponse.json(
      { message: "Could not submit booking reference right now. Please try again." },
      { status: 500 }
    );
  }
}
