import { getSupabaseAdmin, withId } from "@/libs/supabase/admin";
import { requireProfile } from "@/libs/supabase/server";
import { evaluateAndStoreAttempt } from "@/libs/evaluateAttempt";

export async function POST(req) {
  try {
    const { profile, response } = await requireProfile();
    if (response) return response;

    // Parse the request body
    const { AttemptId, testPack, testNumber, domain } = await req.json();

    // Validate required fields
    if (!AttemptId || !testPack || !testNumber || !domain) {
      return new Response(
        JSON.stringify({
          error:
            "All fields (AttemptId, testPack, testNumber, domain) are required.",
        }),
        { status: 400 }
      );
    }

    // Query the database for the specific attempt (must belong to the caller)
    const { data: attempt, error } = await getSupabaseAdmin()
      .from("test_attempts")
      .select("*")
      .eq("id", AttemptId)
      .eq("userId", profile.id)
      .eq("packId", testPack)
      .eq("testId", testNumber)
      .eq("domainId", domain)
      .maybeSingle();

    if (error && error.code !== "22P02") throw error; // 22P02 = invalid uuid → treat as not found

    // Handle case where no attempt is found
    if (!attempt) {
      return new Response(
        JSON.stringify({ error: "Test attempt not found." }),
        { status: 404 }
      );
    }

    // Evaluate once the attempt is submitted, or once its time window is over.
    const timeOver = new Date(attempt.endTime).getTime() < Date.now();
    const readyForEvaluation =
      attempt.status === "evaluated" ||
      attempt.status === "completed" ||
      (attempt.status === "attempting" && timeOver);

    if (!readyForEvaluation) {
      return new Response(JSON.stringify(withId(attempt)), { status: 200 });
    }

    const report = await evaluateAndStoreAttempt(attempt, { profile });

    return new Response(
      JSON.stringify({ ...withId(attempt), status: "evaluated", report: withId(report) }),
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching unique test attempt:", error);
    return new Response(
      JSON.stringify({ error: "Failed to fetch test attempt." }),
      { status: 500 }
    );
  }
}
