import { getSupabaseAdmin, withId } from "@/libs/supabase/admin";
import { requireProfile } from "@/libs/supabase/server";
import { evaluateAndStoreAttempt } from "@/libs/evaluateAttempt";

function formatRemainingFromEnd(endTimeIso) {
    const ms = Math.max(0, new Date(endTimeIso).getTime() - Date.now());
    const totalSeconds = Math.floor(ms / 1000);
    const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return `${hours} : ${minutes} : ${seconds}`;
}

export async function POST(req) {
    try {
        const { profile, response: authResponse } = await requireProfile();
        if (authResponse) return authResponse;

        const { registeredTestId, domainId, packId, testId, responses, timeRemainingOnCompletion } = await req.json();

        // Validate input fields
        if (!registeredTestId || !domainId || !packId || !testId || !responses || typeof responses !== "object") {
            return new Response(
                JSON.stringify({ error: "All required fields must be provided." }),
                { status: 400 }
            );
        }

        const supabase = getSupabaseAdmin();

        // Find the test attempt for the signed-in user
        const { data: existingAttempt, error: findErr } = await supabase
            .from("test_attempts")
            .select("*")
            .eq("userId", profile.id)
            .eq("registeredTestId", registeredTestId)
            .eq("domainId", domainId)
            .eq("packId", packId)
            .eq("testId", testId)
            .maybeSingle();

        if (findErr) {
            if (findErr.code === "22P02") {
                return new Response(
                    JSON.stringify({ error: "Test attempt not found." }),
                    { status: 404 }
                );
            }
            throw findErr;
        }

        if (!existingAttempt) {
            return new Response(
                JSON.stringify({ error: "Test attempt not found." }),
                { status: 404 }
            );
        }

        if (existingAttempt.status !== "attempting") {
            const report = await evaluateAndStoreAttempt(existingAttempt, { profile });
            return new Response(
                JSON.stringify({
                    message: "Test attempt already completed.",
                    attemptId: existingAttempt.id,
                    status: "evaluated",
                    report: withId(report),
                }),
                { status: 200 }
            );
        }

        const safeRemaining =
            typeof timeRemainingOnCompletion === "string" && timeRemainingOnCompletion.includes(":")
                ? timeRemainingOnCompletion
                : formatRemainingFromEnd(existingAttempt.endTime);

        const { data: updatedAttempt, error: updErr } = await supabase
            .from("test_attempts")
            .update({
                status: "completed",
                responses,
                timeRemainingOnCompletion: safeRemaining,
            })
            .eq("id", existingAttempt.id)
            .select("*")
            .single();
        if (updErr) throw updErr;

        // Immediately run GATE scoring (MCQ negative marking, MSQ exact match, NAT range check) and store report
        const report = await evaluateAndStoreAttempt(updatedAttempt, {
            forceRecompute: true,
            profile,
        });

        return new Response(
            JSON.stringify({
                message: "Test attempt successfully submitted and evaluated.",
                attemptId: updatedAttempt.id,
                status: "evaluated",
                report: withId(report),
            }),
            { status: 200 }
        );
    } catch (error) {
        console.error("Error ending test attempt:", error);
        return new Response(
            JSON.stringify({ error: "Failed to end test attempt." }),
            { status: 500 }
        );
    }
}
