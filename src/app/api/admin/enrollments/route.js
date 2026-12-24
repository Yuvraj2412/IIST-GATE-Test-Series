import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { requireProfile, ADMIN_ROLES } from "@/libs/supabase/server";
import { computeTestAmountInPaise, findOverlappingRegistration } from "@/libs/supabase/testAccess";
import { finalizeVerifiedOrderRegistration } from "@/libs/razorpay";
import {
  parsePackFromTiqrTicket,
  resolveCanonicalTestTitle,
  BRANCH_CODE_TO_TITLE,
} from "@/data/tiqr";

export const dynamic = "force-dynamic";

function parseCsvRows(csvText) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"') {
        if (csvText[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && csvText[i + 1] === "\n") i++;
      row.push(field.trim());
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((c) => c !== "")) rows.push(row);

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? "";
    });
    return obj;
  });
}

function pickField(row, candidates) {
  for (const key of candidates) {
    if (row[key]) return row[key];
  }
  for (const [k, v] of Object.entries(row)) {
    if (v && candidates.some((c) => k.includes(c))) return v;
  }
  return "";
}

export async function POST(req) {
  const { profile: adminProfile, response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const body = await req.json();
    const { action } = body;
    const supabase = getSupabaseAdmin();

    // 1. Approve a pending TiQr ticket claim
    if (action === "approve") {
      const { paymentRowId, overrideRef } = body;
      if (!paymentRowId) {
        return NextResponse.json({ error: "Missing payment record ID." }, { status: 400 });
      }

      const { data: payment, error: payErr } = await supabase
        .from("payments")
        .select("*")
        .eq("id", paymentRowId)
        .maybeSingle();
      if (payErr) throw payErr;
      if (!payment) {
        return NextResponse.json({ error: "Payment claim not found." }, { status: 404 });
      }

      const { data: candidate, error: candErr } = await supabase
        .from("users")
        .select("*")
        .eq("id", payment.user)
        .maybeSingle();
      if (candErr) throw candErr;
      if (!candidate) {
        return NextResponse.json({ error: "Candidate profile not found." }, { status: 404 });
      }

      const pid =
        String(overrideRef || payment.paymentId || "").trim() ||
        `tiqr_verified_${Date.now()}`;

      const result = await finalizeVerifiedOrderRegistration({
        profile: candidate,
        payment,
        pid,
        signature: `verified_via_tiqr_admin:${adminProfile.email}`,
        name: candidate.name,
        test: payment.test,
      });

      return NextResponse.json(
        {
          success: true,
          message: `Approved and unlocked ${payment.test} for ${candidate.email}.`,
          registration: result.registration,
        },
        { status: 200 }
      );
    }

    // 2. Reject an invalid/unpaid TiQr ticket claim
    if (action === "reject") {
      const { paymentRowId } = body;
      if (!paymentRowId) {
        return NextResponse.json({ error: "Missing payment record ID." }, { status: 400 });
      }
      const { data: existingPay } = await supabase
        .from("payments")
        .select("razorpayResponse")
        .eq("id", paymentRowId)
        .maybeSingle();

      const { error: updErr } = await supabase
        .from("payments")
        .update({
          razorpayResponse: {
            ...(existingPay?.razorpayResponse || {}),
            subStatus: "rejected",
          },
          updatedTime: new Date().toISOString(),
        })
        .eq("id", paymentRowId);
      if (updErr) throw updErr;

      return NextResponse.json(
        { success: true, message: "Claim marked as rejected." },
        { status: 200 }
      );
    }

    // 3. Direct manual grant by candidate email + stream + pack + optional TiQr booking ID
    if (action === "grant") {
      const cleanEmail = String(body.email || "").trim().toLowerCase();
      const streamTitle = resolveCanonicalTestTitle(body.branch);
      const packLabel = parsePackFromTiqrTicket(body.pack) || String(body.pack || "").trim();
      const tiqrRef =
        String(body.tiqrReference || "").trim() || `tiqr_manual_${Date.now()}`;

      if (!cleanEmail || !streamTitle || !packLabel) {
        return NextResponse.json(
          { error: "Please provide candidate email, valid GATE branch, and test pack." },
          { status: 400 }
        );
      }

      const testString = `${streamTitle}, ${packLabel}`;
      const amountInPaise = computeTestAmountInPaise(testString);
      if (!amountInPaise) {
        return NextResponse.json(
          { error: `Invalid package combination: ${testString}` },
          { status: 400 }
        );
      }

      const { data: candidate, error: candErr } = await supabase
        .from("users")
        .select("*")
        .eq("email", cleanEmail)
        .maybeSingle();
      if (candErr) throw candErr;
      if (!candidate) {
        return NextResponse.json(
          {
            error: `No IGTS account found for ${cleanEmail}. Ask the candidate to sign in once on igts.dhanakiist.org first.`,
          },
          { status: 404 }
        );
      }

      const existingOverlap = await findOverlappingRegistration(candidate.id, testString);
      if (existingOverlap) {
        return NextResponse.json(
          { error: `${cleanEmail} already has an active registration covering ${testString}.` },
          { status: 409 }
        );
      }

      const orderId = `TIQR-ADM-${Date.now()}-${String(candidate.id).slice(0, 6).toUpperCase()}`;
      const { data: paymentRow, error: payInsErr } = await supabase
        .from("payments")
        .insert({
          amount: amountInPaise / 100,
          updatedTime: new Date().toISOString(),
          receipt: `TIQR-${Date.now()}`.slice(0, 40),
          orderId,
          paymentId: tiqrRef,
          status: "created",
          razorpayResponse: {
            gateway: "tiqr_events",
            subStatus: "verification_pending",
            grantedBy: adminProfile.email,
            tiqrReference: tiqrRef,
          },
          user: candidate.id,
          test: testString,
        })
        .select("*")
        .single();
      if (payInsErr) throw payInsErr;

      const result = await finalizeVerifiedOrderRegistration({
        profile: candidate,
        payment: paymentRow,
        pid: tiqrRef,
        signature: `granted_via_tiqr_admin:${adminProfile.email}`,
        name: candidate.name,
        test: testString,
      });

      return NextResponse.json(
        {
          success: true,
          message: `Unlocked ${testString} for ${candidate.name} (${candidate.email}).`,
          registration: result.registration,
        },
        { status: 200 }
      );
    }

    // 4. Bulk import TiQr Events Attendee CSV export
    if (action === "import-csv") {
      const csvText = String(body.csvText || "").trim();
      if (!csvText) {
        return NextResponse.json(
          { error: "Please paste or upload a non-empty TiQr Events CSV file." },
          { status: 400 }
        );
      }

      const parsedRows = parseCsvRows(csvText);
      if (parsedRows.length === 0) {
        return NextResponse.json(
          { error: "No attendee rows found in CSV." },
          { status: 400 }
        );
      }

      const { data: allUsers, error: uErr } = await supabase
        .from("users")
        .select("*");
      if (uErr) throw uErr;
      const userByEmail = new Map(
        (allUsers || []).map((u) => [String(u.email || "").trim().toLowerCase(), u])
      );

      const { data: pendingPayments } = await supabase
        .from("payments")
        .select("*")
        .eq("status", "created")
        .order("createdAt", { ascending: false });

      let unlockedCount = 0;
      let alreadyEnrolledCount = 0;
      const unmatched = [];

      for (let i = 0; i < parsedRows.length; i++) {
        const r = parsedRows[i];
        const statusVal = pickField(r, ["paymentstatus", "status", "bookingstatus"]).toLowerCase();
        if (
          statusVal &&
          (statusVal.includes("fail") ||
            statusVal.includes("cancel") ||
            statusVal.includes("refund") ||
            statusVal === "pending")
        ) {
          continue;
        }

        const email = pickField(r, ["email", "attendeeemail", "buyeremail", "emailaddress"])
          .trim()
          .toLowerCase();
        const rawTicket = pickField(r, ["tickettype", "ticketname", "ticket", "pack", "category"]);
        const rawBranch = pickField(r, ["branch", "stream", "gatestream", "gatebranch"]);
        const rawBookingId =
          pickField(r, ["bookingid", "ticketid", "orderid", "paymentid", "transactionid", "id"]) ||
          `tiqr_csv_${Date.now()}_${i}`;

        if (!email) continue;

        const candidate = userByEmail.get(email);
        if (!candidate) {
          unmatched.push(`${email} (no IGTS account yet)`);
          continue;
        }

        const packLabel = parsePackFromTiqrTicket(rawTicket);
        if (!packLabel) {
          unmatched.push(`${email} (unrecognized ticket "${rawTicket || "empty"}")`);
          continue;
        }

        // Resolve stream: 1) CSV branch column, 2) candidate's pending TiQr checkout selection, 3) candidate's profile branch
        const matchingPending = (pendingPayments || []).find(
          (p) => p.user === candidate.id && String(p.test || "").endsWith(packLabel)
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
          unmatched.push(`${email} (branch could not be determined)`);
          continue;
        }

        const testString = `${streamTitle}, ${packLabel}`;
        const existingOverlap = await findOverlappingRegistration(candidate.id, testString);
        if (existingOverlap) {
          alreadyEnrolledCount++;
          continue;
        }

        const amountInPaise = computeTestAmountInPaise(testString) || 12000;
        let paymentRow = matchingPending;
        if (!paymentRow) {
          const orderId = `TIQR-CSV-${Date.now()}-${i}`;
          const { data: createdPay, error: cErr } = await supabase
            .from("payments")
            .insert({
              amount: amountInPaise / 100,
              updatedTime: new Date().toISOString(),
              receipt: `TIQR-CSV-${i}`,
              orderId,
              paymentId: rawBookingId,
              status: "created",
              razorpayResponse: {
                gateway: "tiqr_events_csv",
                subStatus: "verification_pending",
                importedBy: adminProfile.email,
                rawRow: r,
              },
              user: candidate.id,
              test: testString,
            })
            .select("*")
            .single();
          if (cErr) throw cErr;
          paymentRow = createdPay;
        }

        await finalizeVerifiedOrderRegistration({
          profile: candidate,
          payment: paymentRow,
          pid: rawBookingId,
          signature: `verified_via_tiqr_csv:${adminProfile.email}`,
          name: candidate.name,
          test: testString,
        });
        unlockedCount++;
      }

      return NextResponse.json(
        {
          success: true,
          unlockedCount,
          alreadyEnrolledCount,
          unmatched,
          message: `Synced TiQr CSV: ${unlockedCount} newly unlocked, ${alreadyEnrolledCount} already active${
            unmatched.length ? `, ${unmatched.length} skipped/unmatched` : ""
          }.`,
        },
        { status: 200 }
      );
    }

    return NextResponse.json({ error: "Unsupported enrollment action." }, { status: 400 });
  } catch (error) {
    console.error("Error in POST /api/admin/enrollments:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process enrollment action." },
      { status: 500 }
    );
  }
}
