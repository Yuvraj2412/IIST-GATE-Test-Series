import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { requireProfile, ADMIN_ROLES } from "@/libs/supabase/server";
import { deliverToEndpoint } from "@/libs/webhooks";

export async function POST(request) {
  const { profile, response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const { endpointId } = await request.json();
    if (!endpointId) {
      return NextResponse.json({ error: "endpointId is required." }, { status: 400 });
    }

    const { data: endpoint, error } = await getSupabaseAdmin()
      .from("webhook_endpoints")
      .select("*")
      .eq("id", endpointId)
      .maybeSingle();

    if (error) throw error;
    if (!endpoint) {
      return NextResponse.json({ error: "Webhook endpoint not found." }, { status: 404 });
    }

    const sampleEvent = endpoint.events?.[0] || "test.ping";
    const sampleData =
      endpoint.target === "dhanak_merch"
        ? {
            testPing: true,
            triggeredBy: profile.email,
            participantEmail: profile.email,
            branch: "Aerospace",
            eligibleForMerchDiscount: true,
            couponHint: "IGTS2027",
          }
        : {
            testPing: true,
            triggeredBy: profile.email,
            site: "https://igts.dhanakiist.org",
            festival: "Dhanak 2027",
            message: "Test webhook delivery from IGTS Admin Console",
          };

    const result = await deliverToEndpoint(endpoint, sampleEvent, sampleData);
    return NextResponse.json({ delivery: result }, { status: 200 });
  } catch (error) {
    console.error("Error testing webhook:", error);
    return NextResponse.json(
      { error: error.message || "Failed to send test webhook." },
      { status: 500 }
    );
  }
}
