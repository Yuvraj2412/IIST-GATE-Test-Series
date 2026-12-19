import { NextResponse } from "next/server";
import { getSupabaseAdmin, withId, withIds } from "@/libs/supabase/admin";
import { getAuthUser, getProfileByAuthId } from "@/libs/supabase/server";
import { getPopulatedRegistrations } from "@/libs/supabase/registrations";

export async function POST() {
    // Identity comes from the Supabase session cookie, not from the request body.
    const authUser = await getAuthUser();
    if (!authUser) {
        return NextResponse.json({ msg: "Not Authenticated" }, { status: 401 });
    }

    try {
        const profile = await getProfileByAuthId(authUser.id);

        if (!profile) {
            return NextResponse.json({ msg: "No user found" }, { status: 200 });
        }

        const supabase = getSupabaseAdmin();
        const [registeredTests, attemptsRes] = await Promise.all([
            getPopulatedRegistrations(profile),
            supabase
                .from("test_attempts")
                .select("id, registeredTestId, domainId, packId, testId, status")
                .eq("userId", profile.id),
        ]);

        const testAttempts = attemptsRes.error ? [] : withIds(attemptsRes.data || []);

        return NextResponse.json(
            { msg: "User Found", user: { ...withId(profile), registeredTests, testAttempts } },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error fetching user data:", error);
        return NextResponse.json({ msg: "Error fetching user data", error: error.message }, { status: 500 });
    }
}
