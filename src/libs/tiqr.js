import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { computeTestAmountInPaise, findOverlappingRegistration } from "@/libs/supabase/testAccess";
import { finalizeVerifiedOrderRegistration } from "@/libs/razorpay";
import { TIQR_EVENT_ID, getTiqrTicketForPack } from "@/data/tiqr";

const TIQR_API_BASE = "https://tiqr.events/api/be";
export const DOUBLE_PAY_GUARD_MS = 5 * 60 * 1000; // 5 minutes

export function splitCandidateName(rawName, fallbackEmail = "") {
  const cleaned = String(rawName || "")
    .trim()
    .replace(/\s+/g, " ");
  if (!cleaned) {
    const prefix = String(fallbackEmail || "").split("@")[0] || "Candidate";
    return { firstName: prefix, lastName: "IGTS" };
  }
  const parts = cleaned.split(" ");
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: "." };
  }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

export function normalizeIndianPhone(rawMobile) {
  const digits = String(rawMobile || "").replace(/\D/g, "");
  const last10 = digits.length >= 10 ? digits.slice(-10) : "";
  // TiQr validates Indian mobile numbers strictly (must begin with 6, 7, 8, or 9).
  const valid10 = /^[6-9]\d{9}$/.test(last10) ? last10 : "9876543210";
  return `+91${valid10}`;
}

/**
 * Calls TiQr Events' participant booking API server-to-server with prefilled candidate details,
 * returning the direct hosted gateway URL (Easebuzz / UPI / Cards / NetBanking) and booking UID.
 */
export async function createTiqrParticipantBooking({ ticketId, profile }) {
  const { firstName, lastName } = splitCandidateName(profile?.name, profile?.email);
  const phoneNumber = normalizeIndianPhone(profile?.mobile);
  const email = String(profile?.email || "").trim().toLowerCase();

  const payload = {
    ticket: Number(ticketId),
    first_name: firstName,
    last_name: lastName,
    email,
    phone_number: phoneNumber,
    quantity: 1,
    applied_discount: "",
    booking_addons: [],
    meta_data: {},
    booking_id: "",
  };

  const res = await fetch(`${TIQR_API_BASE}/participant/booking/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.booking?.uid || !data?.payment?.url_to_redirect) {
    const errMsg =
      data?.non_field_errors?.[0] ||
      data?.detail ||
      "TiQr Events could not initialize payment right now. Please try again.";
    const err = new Error(errMsg);
    err.status = res.status || 502;
    err.details = data;
    throw err;
  }

  const booking = data.booking;
  const payment = data.payment;
  const breakdown = booking?.payment?.payment_breakdown || {};
  const totalPaise = Number(breakdown.total || booking?.payment?.amount || payment.ticket_actual_amount || 0);
  const platformFeePaise = Number(breakdown.platform_fee || 0);

  return {
    bookingUid: booking.uid,
    bookingNumericId: booking.id,
    tiqrBookingId: booking.booking_id || `TIQR-${booking.id}`,
    providerOrderId: payment.txnid || booking?.payment?.provider_order_id || "",
    paymentId: payment.payment_id || booking?.payment?.payment_id || "",
    paymentGateway: payment.payment_gateway || "easebuzz",
    paymentUrl: payment.url_to_redirect,
    callbackUrl: booking?.payment?.callback_url || "",
    totalInRupees: totalPaise ? Number((totalPaise / 100).toFixed(2)) : null,
    platformFeeInRupees: platformFeePaise ? Number((platformFeePaise / 100).toFixed(2)) : 0,
  };
}

/**
 * Queries TiQr Events server-to-server for the live status of a booking by its UID.
 */
export async function fetchTiqrBookingByUid(bookingUid) {
  const cleanUid = String(bookingUid || "").trim();
  if (!cleanUid || !/^[A-Za-z0-9_-]{8,64}$/.test(cleanUid)) return null;

  const res = await fetch(
    `${TIQR_API_BASE}/participant/booking/${encodeURIComponent(cleanUid)}/`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    }
  );
  if (!res.ok) return null;
  return await res.json().catch(() => null);
}

/**
 * Searches TiQr bookings by phone number as a fallback when a user paid outside the direct session.
 */
export async function searchTiqrBookingsByPhone(phoneNumber) {
  const cleanPhone = String(phoneNumber || "").trim();
  if (!cleanPhone) return [];

  const res = await fetch(
    `${TIQR_API_BASE}/participant/booking/search?phone_number=${encodeURIComponent(cleanPhone)}`,
    {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    }
  );
  if (!res.ok) return [];
  const data = await res.json().catch(() => null);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

export function isTiqrBookingConfirmed(booking, expectedTicketId = null) {
  if (!booking || typeof booking !== "object") return false;

  const eventId = Number(booking?.event?.id || booking?.payment?.event || 0);
  if (eventId && eventId !== TIQR_EVENT_ID) return false;

  if (expectedTicketId) {
    const bookedTicketId = Number(
      booking?.ticket_snapshot?.id || booking?.payment?.ticket || booking?.ticket?.id || 0
    );
    if (bookedTicketId && bookedTicketId !== Number(expectedTicketId)) {
      return false;
    }
  }

  const bookingStatus = String(booking.status || "").toLowerCase();
  const paymentStatus = String(booking?.payment?.status || "").toLowerCase();

  if (["cancelled", "failure", "failed", "overbooked"].includes(bookingStatus)) {
    return false;
  }

  if (bookingStatus === "confirmed" || bookingStatus === "accepted") {
    return true;
  }

  if (["paid", "captured", "success", "completed"].includes(paymentStatus)) {
    return true;
  }

  return false;
}

export function isTiqrBookingTerminalFailure(booking) {
  if (!booking || typeof booking !== "object") return false;
  const bookingStatus = String(booking.status || "").toLowerCase();
  const paymentStatus = String(booking?.payment?.status || "").toLowerCase();
  return (
    ["cancelled", "failure", "failed", "overbooked"].includes(bookingStatus) ||
    ["failed", "failure", "cancelled"].includes(paymentStatus)
  );
}

export function extractPackFromTestString(testString) {
  const idx = String(testString || "").indexOf(", ");
  return idx !== -1 ? String(testString).slice(idx + 2).trim() : "";
}

/**
 * Server-to-server verification pipeline:
 * 1. Checks tracked TiQr booking UIDs in `public.payments` against TiQr's live API.
 * 2. Falls back to searching TiQr bookings by the candidate's phone + email for Event 2308.
 * Automatically finalizes & unlocks `public.test_registrations` as soon as TiQr confirms payment.
 */
export async function reconcileTiqrBookingsForUser(profile, targetTest = null) {
  const supabase = getSupabaseAdmin();

  if (targetTest) {
    const existingReg = await findOverlappingRegistration(profile.id, targetTest);
    if (existingReg) {
      return {
        recovered: true,
        alreadyActive: true,
        registration: existingReg,
        message: "Your TiQr Events payment is verified and your mock pack is unlocked!",
      };
    }
  }

  let query = supabase
    .from("payments")
    .select("*")
    .eq("user", profile.id)
    .eq("status", "created")
    .order("createdAt", { ascending: false })
    .limit(8);

  if (targetTest) {
    query = query.eq("test", targetTest);
  }

  const { data: candidatePayments, error } = await query;
  if (error) throw error;

  let activePendingSession = null;

  for (const payRow of candidatePayments || []) {
    const meta = payRow.razorpayResponse || {};
    if (meta.subStatus === "failed" || meta.subStatus === "rejected") continue;
    const bookingUid = meta.bookingUid || null;
    const packPart = extractPackFromTestString(payRow.test);
    const expectedTicket = getTiqrTicketForPack(packPart);

    if (!bookingUid) continue;

    const liveBooking = await fetchTiqrBookingByUid(bookingUid);
    if (!liveBooking) continue;

    if (isTiqrBookingConfirmed(liveBooking, expectedTicket?.ticketId)) {
      const confirmedPid =
        liveBooking.booking_id ||
        liveBooking?.payment?.payment_id ||
        payRow.paymentId ||
        bookingUid;

      const finalized = await finalizeVerifiedOrderRegistration({
        profile,
        payment: payRow,
        pid: confirmedPid,
        signature: `verified_via_tiqr_api:${bookingUid}`,
        name: profile.name,
        test: payRow.test,
      });

      return {
        recovered: true,
        tiqrBookingId: liveBooking.booking_id,
        bookingUid,
        ...finalized,
        message: "Payment confirmed by TiQr Events! Your mock tests are now unlocked.",
      };
    }

    if (isTiqrBookingTerminalFailure(liveBooking)) {
      await supabase
        .from("payments")
        .update({
          razorpayResponse: {
            ...meta,
            subStatus: "failed",
          },
          updatedTime: new Date().toISOString(),
        })
        .eq("id", payRow.id);
      continue;
    }

    const createdMs = new Date(payRow.createdAt || payRow.updatedTime || 0).getTime();
    const guardExpiresAtMs = Number(meta.guardExpiresAtMs || createdMs + DOUBLE_PAY_GUARD_MS);
    if (!activePendingSession && meta.paymentUrl && Date.now() < guardExpiresAtMs) {
      activePendingSession = {
        paymentRowId: payRow.id,
        orderId: payRow.orderId,
        bookingUid,
        tiqrBookingId: meta.tiqrBookingId || payRow.orderId,
        providerOrderId: meta.providerOrderId || payRow.paymentId || "",
        paymentUrl: meta.paymentUrl,
        totalInRupees: meta.totalInRupees || payRow.amount,
        platformFeeInRupees: meta.platformFeeInRupees || 0,
        guardExpiresAt: new Date(guardExpiresAtMs).toISOString(),
        remainingSeconds: Math.max(0, Math.ceil((guardExpiresAtMs - Date.now()) / 1000)),
      };
    }
  }

  // Fallback: check TiQr phone search in case candidate completed payment on another tab/link
  if (targetTest && profile?.mobile && profile?.email) {
    const packPart = extractPackFromTestString(targetTest);
    const expectedTicket = getTiqrTicketForPack(packPart);
    if (expectedTicket) {
      const phoneBookings = await searchTiqrBookingsByPhone(normalizeIndianPhone(profile.mobile));
      const cleanEmail = String(profile.email).trim().toLowerCase();

      for (const b of phoneBookings) {
        const bEmail = String(b?.email || "").trim().toLowerCase();
        if (bEmail && bEmail !== cleanEmail) continue;
        if (!isTiqrBookingConfirmed(b, expectedTicket.ticketId)) continue;

        const bId = b.booking_id || b.uid;
        if (!bId) continue;

        // Ensure this TiQr booking hasn't already been redeemed
        const { data: alreadyUsed } = await supabase
          .from("payments")
          .select("id, status")
          .eq("paymentId", bId)
          .eq("status", "paid")
          .maybeSingle();
        if (alreadyUsed) continue;

        const amountInPaise = computeTestAmountInPaise(targetTest) || 12000;
        const { data: newPayRow, error: insErr } = await supabase
          .from("payments")
          .insert({
            amount: amountInPaise / 100,
            updatedTime: new Date().toISOString(),
            receipt: String(bId).slice(0, 40),
            orderId: b.booking_id || `TIQR-${Date.now()}`,
            paymentId: bId,
            status: "created",
            razorpayResponse: {
              gateway: "tiqr_events_auto_search",
              subStatus: "tiqr_initiated",
              bookingUid: b.uid,
              tiqrBookingId: b.booking_id,
            },
            user: profile.id,
            test: targetTest,
          })
          .select("*")
          .single();

        if (!insErr && newPayRow) {
          const finalized = await finalizeVerifiedOrderRegistration({
            profile,
            payment: newPayRow,
            pid: bId,
            signature: `verified_via_tiqr_search:${b.uid || bId}`,
            name: profile.name,
            test: targetTest,
          });

          return {
            recovered: true,
            tiqrBookingId: b.booking_id,
            bookingUid: b.uid,
            ...finalized,
            message: "Found and verified your confirmed TiQr Events booking! Pack unlocked.",
          };
        }
      }
    }
  }

  return {
    recovered: false,
    activeSession: activePendingSession,
    message: activePendingSession
      ? "Payment is still awaiting confirmation from TiQr Events / Easebuzz."
      : "No completed payment detected for this package yet.",
  };
}
