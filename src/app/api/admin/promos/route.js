import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { requireProfile, ADMIN_ROLES } from "@/libs/supabase/server";
import { isValidWebhookUrl } from "@/libs/webhooks";
import {
  FLOATING_PROMO_MARKER,
  buildPromoRowPayload,
  isFloatingPromoRow,
  parsePromoMeta,
  serializePromoRow,
  uploadPromoImageDataUrl,
} from "@/libs/promos";

export const dynamic = "force-dynamic";

function isValidPromoLink(rawUrl) {
  const val = String(rawUrl || "").trim();
  if (!val) return false;
  if (val.startsWith("/")) return true;
  return isValidWebhookUrl(val);
}

export async function GET() {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("webhook_endpoints")
      .select("*")
      .contains("events", [FLOATING_PROMO_MARKER])
      .order("updatedAt", { ascending: false });

    if (error) throw error;
    return NextResponse.json(
      { promos: (data || []).map(serializePromoRow).filter(Boolean) },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to load floating merch promos." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const body = await request.json();

    if (body?.action === "upload-image") {
      const imageUrl = await uploadPromoImageDataUrl(body.dataUrl, body.fileName);
      return NextResponse.json({ imageUrl }, { status: 200 });
    }

    if (!String(body?.title || "").trim()) {
      return NextResponse.json(
        { error: "Please enter a title for the floating merch / promo card." },
        { status: 400 }
      );
    }

    if (!isValidPromoLink(body?.ctaUrl)) {
      return NextResponse.json(
        { error: "Please provide a valid https:// destination link (e.g. https://dhanakiist.org)." },
        { status: 400 }
      );
    }

    const rowPayload = buildPromoRowPayload(body);
    const { data, error } = await getSupabaseAdmin()
      .from("webhook_endpoints")
      .insert(rowPayload)
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ promo: serializePromoRow(data) }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to publish floating promo." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const body = await request.json();
    const id = String(body?.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Promo ID is required." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await supabase
      .from("webhook_endpoints")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!existing || !isFloatingPromoRow(existing)) {
      return NextResponse.json({ error: "Floating promo not found." }, { status: 404 });
    }

    if (body.ctaUrl !== undefined && !isValidPromoLink(body.ctaUrl)) {
      return NextResponse.json(
        { error: "Please provide a valid https:// destination link." },
        { status: 400 }
      );
    }

    const existingMeta = parsePromoMeta(existing.secret);
    const mergedPayload = buildPromoRowPayload(
      {
        title: body.title ?? existing.name,
        ctaUrl: body.ctaUrl ?? existing.url,
        category: body.category ?? existing.target,
        enabled: typeof body.enabled === "boolean" ? body.enabled : existing.enabled,
        badge: body.badge,
        description: body.description,
        priceTag: body.priceTag,
        originalPrice: body.originalPrice,
        imageUrl: body.imageUrl,
        ctaText: body.ctaText,
        pillLabel: body.pillLabel,
        accent: body.accent,
      },
      existingMeta
    );

    const { data: updated, error: updErr } = await supabase
      .from("webhook_endpoints")
      .update(mergedPayload)
      .eq("id", id)
      .select("*")
      .single();

    if (updErr) throw updErr;
    return NextResponse.json({ promo: serializePromoRow(updated) }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to update floating promo." },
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
      return NextResponse.json({ error: "Promo ID is required." }, { status: 400 });
    }

    const { error } = await getSupabaseAdmin()
      .from("webhook_endpoints")
      .delete()
      .eq("id", id)
      .contains("events", [FLOATING_PROMO_MARKER]);

    if (error) throw error;
    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to delete floating promo." },
      { status: 500 }
    );
  }
}
