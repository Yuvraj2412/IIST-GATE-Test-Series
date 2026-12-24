import { NextResponse } from "next/server";
import { getSupabaseAdmin, withId, withIds } from "@/libs/supabase/admin";
import { requireProfile, ADMIN_ROLES } from "@/libs/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const { searchParams } = new URL(req.url);
    const domainId = (searchParams.get("domainId") || "").trim();
    const packId = (searchParams.get("packId") || "").trim();
    const testId = (searchParams.get("testId") || "").trim();
    const q = (searchParams.get("q") || "").trim().toLowerCase();

    const supabase = getSupabaseAdmin();

    const buildQuery = (includeSolution) => {
      const cols = includeSolution
        ? "id, questionId, domainId, packId, testId, section, type, questionText, diagramLink, options, correctAnswers, marks, negativeMarks, difficulty, solution, createdAt"
        : "id, questionId, domainId, packId, testId, section, type, questionText, diagramLink, options, correctAnswers, marks, negativeMarks, difficulty, createdAt";

      let query = supabase.from("questions").select(cols).order("createdAt", { ascending: true });
      if (domainId && domainId !== "ALL") query = query.eq("domainId", domainId);
      if (packId && packId !== "ALL") query = query.eq("packId", packId);
      if (testId && testId !== "ALL") query = query.eq("testId", testId);
      return query.limit(200);
    };

    let { data, error } = await buildQuery(true);
    if (
      error &&
      (error.code === "PGRST204" ||
        error.code === "42703" ||
        String(error.message || "").includes("solution"))
    ) {
      const fallback = await buildQuery(false);
      data = fallback.data;
      error = fallback.error;
    }
    if (error) throw error;

    let questions = withIds(data || []);
    if (q) {
      questions = questions.filter(
        (item) =>
          String(item.questionId || "").toLowerCase().includes(q) ||
          String(item.questionText || "").toLowerCase().includes(q)
      );
    }

    // Sort aptitude before subject while preserving creation order
    questions.sort((a, b) => {
      if (a.section !== b.section) return a.section === "aptitude" ? -1 : 1;
      return 0;
    });

    return NextResponse.json({ questions }, { status: 200 });
  } catch (error) {
    console.error("Error listing questions for editor:", error);
    return NextResponse.json(
      { error: error.message || "Failed to load questions." },
      { status: 500 }
    );
  }
}

export async function PATCH(req) {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const body = await req.json();
    const {
      id,
      questionId,
      domainId,
      packId,
      testId,
      section,
      type,
      questionText,
      diagramLink,
      options,
      correctAnswers,
      marks,
      negativeMarks,
      difficulty,
      solution,
    } = body;

    if ((!id && !questionId) || !String(questionText || "").trim()) {
      return NextResponse.json(
        { error: "Question identifier and question text are required." },
        { status: 400 }
      );
    }

    const parsedAnswers = Array.isArray(correctAnswers)
      ? correctAnswers.map((a) => String(a).trim()).filter(Boolean)
      : String(correctAnswers || "")
          .split(/[,;]/)
          .map((a) => a.trim())
          .filter(Boolean);

    if (parsedAnswers.length === 0) {
      return NextResponse.json(
        { error: "At least one correct answer is required." },
        { status: 400 }
      );
    }

    const normalizedType = ["MCQ_SINGLE", "MCQ_MULTIPLE", "NUMERICAL"].includes(type)
      ? type
      : "MCQ_SINGLE";

    const normalizedOptions =
      normalizedType === "NUMERICAL"
        ? []
        : (Array.isArray(options) ? options : [])
            .map((opt, idx) => ({
              optionId: String(opt?.optionId || String.fromCharCode(97 + idx))
                .trim()
                .toLowerCase(),
              optionText: String(opt?.optionText ?? ""),
              optionImage: String(opt?.optionImage || "").trim(),
            }))
            .filter((opt) => opt.optionText.trim() !== "" || opt.optionImage !== "");

    if (normalizedType !== "NUMERICAL" && normalizedOptions.length < 2) {
      return NextResponse.json(
        { error: "MCQ/MSQ questions require at least 2 non-empty options." },
        { status: 400 }
      );
    }

    const updatePayload = {
      questionText: String(questionText).trim(),
      diagramLink: String(diagramLink || "").trim() || null,
      options: normalizedOptions,
      correctAnswers: parsedAnswers,
      type: normalizedType,
    };

    if (domainId && ["ECE", "Aerospace", "Mechanical"].includes(domainId)) {
      updatePayload.domainId = domainId;
    }
    if (packId && ["Pack 1", "Pack 2"].includes(packId)) {
      updatePayload.packId = packId;
    }
    if (testId && ["Test 1", "Test 2", "Test 3"].includes(testId)) {
      updatePayload.testId = testId;
    }
    if (section && ["aptitude", "subject"].includes(section)) {
      updatePayload.section = section;
    }
    if (difficulty && ["easy", "medium", "hard"].includes(difficulty)) {
      updatePayload.difficulty = difficulty;
    }
    if (marks !== undefined && marks !== "") {
      updatePayload.marks = Number(marks);
    }
    if (negativeMarks !== undefined && negativeMarks !== "") {
      updatePayload.negativeMarks = normalizedType === "MCQ_SINGLE" ? Number(negativeMarks) : 0;
    }
    if (solution !== undefined) {
      updatePayload.solution = String(solution || "").trim() || null;
    }

    const supabase = getSupabaseAdmin();
    const runUpdate = (payload) => {
      let q = supabase.from("questions").update(payload);
      q = id ? q.eq("id", id) : q.eq("questionId", questionId);
      return q.select().maybeSingle();
    };

    let { data: updated, error } = await runUpdate(updatePayload);
    if (
      error &&
      (error.code === "PGRST204" ||
        error.code === "42703" ||
        String(error.message || "").includes("solution"))
    ) {
      const { solution: _ignored, ...withoutSolution } = updatePayload;
      const retry = await runUpdate(withoutSolution);
      updated = retry.data;
      error = retry.error;
    }

    if (error) throw error;
    if (!updated) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }

    return NextResponse.json(
      {
        success: true,
        message: `Question ${updated.questionId} updated successfully.`,
        question: withId(updated),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating question:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update question." },
      { status: 500 }
    );
  }
}

export async function DELETE(req) {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const { searchParams } = new URL(req.url);
    const questionId = (searchParams.get("questionId") || "").trim();
    const id = (searchParams.get("id") || "").trim();

    if (!questionId && !id) {
      return NextResponse.json({ error: "Missing question identifier." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    let q = supabase.from("questions").delete();
    q = id ? q.eq("id", id) : q.eq("questionId", questionId);
    const { error } = await q;
    if (error) throw error;

    return NextResponse.json(
      { success: true, message: "Question deleted successfully." },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error deleting question:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete question." },
      { status: 500 }
    );
  }
}
