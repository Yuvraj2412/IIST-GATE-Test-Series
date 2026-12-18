import crypto from "crypto";
import { getSupabaseAdmin } from "@/libs/supabase/admin";

export const WEBHOOK_TARGETS = [
  { id: "dhanak_website", label: "DHANAK Website (dhanakiist.org)" },
  { id: "dhanak_merch", label: "DHANAK Merch Store" },
  { id: "custom", label: "Custom Endpoint" },
];

export const WEBHOOK_EVENTS = [
  { id: "user.registered", label: "Candidate Registered" },
  { id: "test.enrolled", label: "Test Pack Enrolled" },
  { id: "payment.captured", label: "Razorpay Payment Captured" },
  { id: "test.completed", label: "Mock Test Completed" },
  { id: "lecture.watched", label: "Lecture Watched / Updated" },
  { id: "merch.order_sync", label: "DHANAK Merch Eligibility Sync" },
];

export function generateWebhookSecret() {
  return `whsec_${crypto.randomBytes(24).toString("hex")}`;
}

export function signWebhookPayload(secret, timestamp, rawBody) {
  if (!secret) return "";
  const hmac = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  return `t=${timestamp},v1=${hmac}`;
}

export function isValidWebhookUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || "").trim());
    if (parsed.protocol === "https:") return true;
    if (parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function deliverToEndpoint(endpoint, event, data) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const payload = {
    id: `evt_${crypto.randomBytes(12).toString("hex")}`,
    event,
    target: endpoint.target,
    source: "igts.dhanakiist.org",
    createdAt: new Date().toISOString(),
    data,
  };
  const rawBody = JSON.stringify(payload);
  const signature = signWebhookPayload(endpoint.secret || "", timestamp, rawBody);

  const startedAt = Date.now();
  let responseStatus = 0;
  let responseBody = "";
  let success = false;

  try {
    const res = await fetch(endpoint.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "IGTS-Dhanak2027-Webhooks/1.0",
        "X-IGTS-Event": event,
        "X-IGTS-Target": endpoint.target,
        "X-IGTS-Timestamp": timestamp,
        ...(signature ? { "X-IGTS-Signature": signature } : {}),
      },
      body: rawBody,
      signal: AbortSignal.timeout(8000),
    });

    responseStatus = res.status;
    responseBody = (await res.text()).slice(0, 500);
    success = res.ok;
  } catch (err) {
    responseStatus = 0;
    responseBody = err?.message || "Network timeout or connection refused";
    success = false;
  }

  const durationMs = Date.now() - startedAt;

  // Record delivery log & update endpoint metadata (best-effort)
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from("webhook_deliveries").insert({
      endpointId: endpoint.id,
      event,
      payload,
      responseStatus,
      responseBody,
      success,
      durationMs,
    });

    await supabase
      .from("webhook_endpoints")
      .update({
        lastStatus: responseStatus,
        lastTriggeredAt: new Date().toISOString(),
      })
      .eq("id", endpoint.id);
  } catch (logErr) {
    console.warn("Failed to log webhook delivery:", logErr?.message);
  }

  return {
    success,
    responseStatus,
    responseBody,
    durationMs,
    event,
    payload,
  };
}

export async function dispatchWebhooks(event, data) {
  try {
    const supabase = getSupabaseAdmin();
    const { data: endpoints, error } = await supabase
      .from("webhook_endpoints")
      .select("*")
      .eq("enabled", true)
      .contains("events", [event]);

    if (error || !Array.isArray(endpoints) || endpoints.length === 0) {
      return [];
    }

    const results = await Promise.allSettled(
      endpoints.map((ep) => deliverToEndpoint(ep, event, data))
    );
    return results;
  } catch {
    return [];
  }
}
