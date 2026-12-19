import { getSupabaseAdmin, withId } from "@/libs/supabase/admin";

/**
 * Returns a user's test registrations with joined payment info in a single DB round-trip:
 *   { _id, ..., payment: { _id, status, amount }, userId: { _id, name, email } }
 */
export async function getPopulatedRegistrations(profile) {
    const supabase = getSupabaseAdmin();

    const { data: registrations, error } = await supabase
        .from("test_registrations")
        .select("*, payment:payments(id, status, amount)")
        .eq("userId", profile.id)
        .order("createdAt", { ascending: true });
    if (error) throw error;
    if (!registrations || registrations.length === 0) return [];

    const userRef = { _id: profile.id, id: profile.id, name: profile.name, email: profile.email };

    return registrations.map((r) => {
        const payRow = Array.isArray(r.payment) ? r.payment[0] : r.payment;
        return {
            ...withId(r),
            payment: payRow ? withId(payRow) : null,
            userId: userRef,
        };
    });
}
