import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { FLOATING_PROMO_MARKER, serializePromoRow } from "@/libs/promos";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("webhook_endpoints")
      .select("*")
      .eq("enabled", true)
      .contains("events", [FLOATING_PROMO_MARKER])
      .order("updatedAt", { ascending: false })
      .limit(6);

    if (error) {
      return NextResponse.json(
        { promos: [] },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const promos = (data || []).map(serializePromoRow).filter(Boolean);
    return NextResponse.json(
      { promos },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { promos: [] },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}
