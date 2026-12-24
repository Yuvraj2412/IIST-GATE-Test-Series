import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { requireProfile, ADMIN_ROLES } from "@/libs/supabase/server";
import {
  WEBHOOK_EVENTS,
  WEBHOOK_TARGETS,
  generateWebhookSecret,
  isValidWebhookUrl,
} from "@/libs/webhooks";
import { isFloatingPromoRow } from "@/libs/promos";

const VALID_TARGETS = new Set(WEBHOOK_TARGETS.map((t) => t.id));
const VALID_EVENTS = new Set(WEBHOOK_EVENTS.map((e) => e.id));

export async function GET() {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("webhook_endpoints")
      .select("*")
      .order("createdAt", { ascending: false });

    if (error) throw error;
    const webhooks = (data || []).filter((row) => !isFloatingPromoRow(row));
    return NextResponse.json({ webhooks }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to list webhooks." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const target = String(body.target || "custom").trim();
    const url = String(body.url || "").trim();
    const secret = String(body.secret || "").trim() || generateWebhookSecret();
    const events = Array.isArray(body.events)
      ? body.events.filter((e) => VALID_EVENTS.has(e))
      : [];
    const enabled = body.enabled !== false;

    if (!name || !VALID_TARGETS.has(target) || !isValidWebhookUrl(url)) {
      return NextResponse.json(
        { error: "Provide a valid name, target (DHANAK Website / Merch / Custom), and https:// URL." },
        { status: 400 }
      );
    }

    if (events.length === 0) {
      return NextResponse.json(
        { error: "Select at least one webhook event to subscribe to." },
        { status: 400 }
      );
    }

    const { data, error } = await getSupabaseAdmin()
      .from("webhook_endpoints")
      .insert({
        name,
        target,
        url,
        secret,
        events,
        enabled,
      })
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ webhook: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to create webhook." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Webhook id is required." }, { status: 400 });
    }

    const updates = {};
    if (typeof body.enabled === "boolean") updates.enabled = body.enabled;
    if (typeof body.name === "string" && body.name.trim()) updates.name = body.name.trim();
    if (typeof body.url === "string") {
      if (!isValidWebhookUrl(body.url)) {
        return NextResponse.json({ error: "Invalid webhook URL." }, { status: 400 });
      }
      updates.url = body.url.trim();
    }
    if (Array.isArray(body.events)) {
      updates.events = body.events.filter((e) => VALID_EVENTS.has(e));
    }
    if (body.regenerateSecret === true) {
      updates.secret = generateWebhookSecret();
    }

    const { data, error } = await getSupabaseAdmin()
      .from("webhook_endpoints")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ webhook: data }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to update webhook." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Webhook id is required." }, { status: 400 });
    }

    const { error } = await getSupabaseAdmin().from("webhook_endpoints").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to delete webhook." },
      { status: 500 }
    );
  }
}
