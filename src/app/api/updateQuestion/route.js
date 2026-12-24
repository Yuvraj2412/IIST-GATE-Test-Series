import { NextResponse } from "next/server";
import { getSupabaseAdmin, withId } from "@/libs/supabase/admin";
import { requireProfile, ADMIN_ROLES } from "@/libs/supabase/server";

export async function POST(req) {
  try {
    const { response: authResponse } = await requireProfile({ roles: ADMIN_ROLES });
    if (authResponse) return authResponse;

    const body = await req.json();
    const {
      questionId,
      questionText,
      diagramLink,
      options,
      correctAnswers,
      marks,
      negativeMarks,
      section,
      type,
      difficulty,
      solution,
    } = body;

    if (!questionId || !String(questionText || "").trim()) {
      return NextResponse.json(
        { error: "Question ID and question text are required." },
        { status: 400 }
      );
    }

    const updatePayload = {
      questionText: String(questionText).trim(),
    };

    if (options !== undefined) {
      updatePayload.options = Array.isArray(options)
        ? options.map((opt, idx) => ({
            optionId: String(opt?.optionId || String.fromCharCode(97 + idx)).trim(),
            optionText: String(opt?.optionText || ""),
            optionImage: String(opt?.optionImage || "").trim(),
          }))
        : [];
    }

    if (diagramLink !== undefined) {
      const cleanDiagram = String(diagramLink || "").trim();
      updatePayload.diagramLink = cleanDiagram ? cleanDiagram : null;
    }

    if (correctAnswers !== undefined) {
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
      updatePayload.correctAnswers = parsedAnswers;
    }

    if (marks !== undefined && marks !== "") {
      updatePayload.marks = Number(marks);
    }
    if (negativeMarks !== undefined && negativeMarks !== "") {
      updatePayload.negativeMarks = Number(negativeMarks);
    }
    if (section && ["aptitude", "subject"].includes(section)) {
      updatePayload.section = section;
    }
    if (type && ["MCQ_SINGLE", "MCQ_MULTIPLE", "NUMERICAL"].includes(type)) {
      updatePayload.type = type;
      if (type === "NUMERICAL" && options === undefined) {
        updatePayload.options = [];
      }
    }
    if (difficulty && ["easy", "medium", "hard"].includes(difficulty)) {
      updatePayload.difficulty = difficulty;
    }
    if (solution !== undefined) {
      updatePayload.solution = String(solution || "").trim() || null;
    }

    const supabase = getSupabaseAdmin();
    let { data: updatedQuestion, error } = await supabase
      .from("questions")
      .update(updatePayload)
      .eq("questionId", questionId)
      .select()
      .maybeSingle();

    if (
      error &&
      (error.code === "PGRST204" ||
        error.code === "42703" ||
        String(error.message || "").includes("solution"))
    ) {
      const { solution: _ignored, ...withoutSolution } = updatePayload;
      const retry = await supabase
        .from("questions")
        .update(withoutSolution)
        .eq("questionId", questionId)
        .select()
        .maybeSingle();
      updatedQuestion = retry.data;
      error = retry.error;
    }

    if (error) throw error;

    if (!updatedQuestion) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }

    return NextResponse.json(
      {
        success: true,
        message: "Question updated successfully.",
        updatedQuestion: withId(updatedQuestion),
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
