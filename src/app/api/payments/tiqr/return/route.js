import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function sanitizeReturnPath(raw) {
  const val = String(raw || "").trim();
  if (!val || !val.startsWith("/") || val.startsWith("//")) {
    return "/tests";
  }
  return val;
}

function buildRedirectResponse(request, paymentStatus = "") {
  const reqUrl = new URL(request.url);
  const returnTo = sanitizeReturnPath(reqUrl.searchParams.get("returnTo"));
  const target = new URL(returnTo, reqUrl.origin);

  const normalizedStatus = String(paymentStatus || "").trim().toLowerCase();
  if (
    ["usercancelled", "cancelled", "cancel", "failure", "failed", "dropped", "bounced"].includes(
      normalizedStatus
    )
  ) {
    target.searchParams.set("payment_status", "cancelled");
  } else if (["success", "paid", "captured", "completed"].includes(normalizedStatus)) {
    target.searchParams.set("payment_status", "success");
  } else {
    target.searchParams.set("payment_status", "returned");
  }

  return NextResponse.redirect(target, 303);
}

export async function GET(request) {
  const reqUrl = new URL(request.url);
  const status = reqUrl.searchParams.get("status") || "";
  return buildRedirectResponse(request, status);
}

export async function POST(request) {
  let status = "";
  try {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const json = await request.json().catch(() => ({}));
      status = json?.status || json?.payment_status || "";
    } else {
      const formData = await request.formData().catch(() => null);
      if (formData) {
        status = String(formData.get("status") || formData.get("payment_status") || "");
      }
    }
  } catch {
    status = "";
  }
  return buildRedirectResponse(request, status);
}
