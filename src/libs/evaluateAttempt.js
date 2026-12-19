import { getSupabaseAdmin, withId } from "@/libs/supabase/admin";
import { dispatchWebhooks } from "@/libs/webhooks";
import { DEMO_SOLUTIONS_BY_ID } from "@/data/demoQuestions";

const RANK_RANGES = {
  Aerospace: [
    { minScore: 80, rankRange: "1-500" },
    { minScore: 70, rankRange: "500-1000" },
    { minScore: 60, rankRange: "1000-2000" },
    { minScore: 50, rankRange: "2000-5000" },
    { minScore: 40, rankRange: "5000-10000" },
    { minScore: 30, rankRange: "10000-15000" },
    { minScore: 20, rankRange: "15000-20000" },
    { minScore: 10, rankRange: "20000-30000" },
    { minScore: 0, rankRange: "30000+" },
  ],
  Mechanical: [
    { minScore: 85, rankRange: "1-500" },
    { minScore: 75, rankRange: "500-1000" },
    { minScore: 65, rankRange: "1000-2000" },
    { minScore: 55, rankRange: "2000-5000" },
    { minScore: 45, rankRange: "5000-10000" },
    { minScore: 35, rankRange: "10000-15000" },
    { minScore: 25, rankRange: "15000-20000" },
    { minScore: 15, rankRange: "20000-30000" },
    { minScore: 0, rankRange: "30000+" },
  ],
  ECE: [
    { minScore: 90, rankRange: "1-500" },
    { minScore: 80, rankRange: "500-1000" },
    { minScore: 70, rankRange: "1000-2000" },
    { minScore: 60, rankRange: "2000-5000" },
    { minScore: 50, rankRange: "5000-10000" },
    { minScore: 40, rankRange: "10000-15000" },
    { minScore: 30, rankRange: "15000-20000" },
    { minScore: 20, rankRange: "20000-30000" },
    { minScore: 0, rankRange: "30000+" },
  ],
};

/**
 * Checks a Numerical Answer Type (NAT) response against expected value(s).
 * Supports:
 * - Single exact number (with floating-point tolerance 1e-4)
 * - Range string like "12.4-12.6", "-3.5 to -3.1", or "12.4:12.6"
 * - Two-element bounds array like ["12.4", "12.6"]
 */
export function isNumericalMatch(response, correctAnswers) {
  const resStr = String(response ?? "").trim();
  if (!resStr) return false;

  const list = Array.isArray(correctAnswers) ? correctAnswers : [correctAnswers];
  const cleaned = list.map((v) => String(v ?? "").trim()).filter(Boolean);
  if (cleaned.length === 0) return false;

  const resNum = Number(resStr);
  if (Number.isNaN(resNum)) {
    return cleaned.some((exp) => exp === resStr);
  }

  // Two numeric bounds stored as separate array elements: [min, max]
  if (cleaned.length === 2) {
    const a = Number(cleaned[0]);
    const b = Number(cleaned[1]);
    if (!Number.isNaN(a) && !Number.isNaN(b)) {
      const low = Math.min(a, b);
      const high = Math.max(a, b);
      return resNum >= low - 1e-6 && resNum <= high + 1e-6;
    }
  }

  for (const expStr of cleaned) {
    if (resStr === expStr) return true;

    // Range format: "-5.2 to -4.8", "12.4-12.6", "12.4 : 12.6"
    const rangeMatch = expStr.match(
      /^(-?\d+(?:\.\d+)?)\s*(?:to|:|–|—|-)\s*(-?\d+(?:\.\d+)?)$/i
    );
    if (rangeMatch) {
      const low = Math.min(Number(rangeMatch[1]), Number(rangeMatch[2]));
      const high = Math.max(Number(rangeMatch[1]), Number(rangeMatch[2]));
      if (resNum >= low - 1e-6 && resNum <= high + 1e-6) return true;
    }

    const expNum = Number(expStr);
    if (!Number.isNaN(expNum) && Math.abs(resNum - expNum) <= 1e-4) {
      return true;
    }
  }

  return false;
}

/**
 * Returns the exact negative marking penalty (as a positive magnitude) for an incorrect answer
 * according to official GATE rules:
 * - MCQ_SINGLE: explicit `negativeMarks` if > 0, else 1/3 for 1-mark and 2/3 for 2-mark (marks / 3)
 * - MCQ_MULTIPLE (MSQ): 0 (no negative marking in GATE)
 * - NUMERICAL (NAT): 0 (no negative marking in GATE)
 */
export function getGateNegativePenalty(question) {
  if (question.type !== "MCQ_SINGLE") {
    return 0;
  }
  const explicitNeg = Number(question.negativeMarks);
  if (Number.isFinite(explicitNeg) && explicitNeg > 0) {
    return explicitNeg;
  }
  const marks = Number(question.marks) || 0;
  return marks > 0 ? marks / 3 : 0;
}

const emptySection = () => ({
  correctedQuestions: [],
  incorrectQuestions: [],
  unattemptedQuestions: [],
  score: {
    positive: 0,
    negative: 0,
    total: 0,
  },
  accuracy: 0,
});

const isAnswered = (response) =>
  response !== undefined &&
  response !== null &&
  String(response).trim() !== "" &&
  !(Array.isArray(response) && response.length === 0);

const normalizeOptionId = (val) => String(val ?? "").trim().toLowerCase();

function formatAnswerDisplay(ans) {
  if (Array.isArray(ans)) return ans.map((v) => String(v ?? "").trim()).filter(Boolean).join(", ");
  return String(ans ?? "").trim();
}

export function computeGateReport(attemptId, domainId, responses = {}, questions = []) {
  const sections = {
    aptitude: emptySection(),
    subject: emptySection(),
  };

  // Track exact fractional sums so 3 × (-1/3) = -1.00 cleanly
  const exactTotals = {
    aptitude: { pos: 0, neg: 0 },
    subject: { pos: 0, neg: 0 },
  };

  let maxPossibleMarks = 0;

  for (const row of questions || []) {
    const question = withId(row);
    const qid = question.id;
    const section = question.section === "aptitude" ? "aptitude" : "subject";
    const marks = Number(question.marks) || 0;
    maxPossibleMarks += marks;

    const response = responses[qid] ?? responses[question.questionId];
    const solutionText = question.solution || DEMO_SOLUTIONS_BY_ID[question.questionId] || "";
    const correctList = Array.isArray(question.correctAnswers)
      ? question.correctAnswers
      : [question.correctAnswers].filter((v) => v !== undefined && v !== null);

    if (!isAnswered(response)) {
      sections[section].unattemptedQuestions.push({
        question,
        correctAnswer:
          question.type === "MCQ_MULTIPLE"
            ? formatAnswerDisplay(correctList)
            : formatAnswerDisplay(
                question.type === "NUMERICAL" && correctList.length === 2
                  ? `${correctList[0]} to ${correctList[1]}`
                  : correctList[0] ?? ""
              ),
        yourAnswer: "Not Attempted",
        marks: 0,
        solution: solutionText,
      });
      continue;
    }

    let isCorrect = false;
    let formattedCorrect = "";
    let formattedGiven = "";

    if (question.type === "MCQ_MULTIPLE") {
      const givenSet = [
        ...new Set(
          (Array.isArray(response) ? response : [response])
            .map(normalizeOptionId)
            .filter(Boolean)
        ),
      ].sort();
      const expectedSet = [...new Set(correctList.map(normalizeOptionId).filter(Boolean))].sort();

      isCorrect =
        expectedSet.length > 0 &&
        givenSet.length === expectedSet.length &&
        givenSet.every((val, idx) => val === expectedSet[idx]);

      formattedCorrect = expectedSet.join(", ");
      formattedGiven = givenSet.join(", ");
    } else if (question.type === "NUMERICAL") {
      isCorrect = isNumericalMatch(response, correctList);
      formattedCorrect =
        correctList.length === 2
          ? `${correctList[0]} to ${correctList[1]}`
          : String(correctList[0] ?? "");
      formattedGiven = String(response).trim();
    } else {
      // MCQ_SINGLE
      isCorrect = normalizeOptionId(response) === normalizeOptionId(correctList[0]);
      formattedCorrect = String(correctList[0] ?? "");
      formattedGiven = String(response).trim();
    }

    if (isCorrect) {
      exactTotals[section].pos += marks;
      sections[section].correctedQuestions.push({
        question,
        correctAnswer: formattedCorrect,
        yourAnswer: formattedGiven,
        marks: Number(marks.toFixed(2)),
        solution: solutionText,
      });
    } else {
      const penalty = getGateNegativePenalty(question);
      exactTotals[section].neg -= penalty;
      sections[section].incorrectQuestions.push({
        question,
        correctAnswer: formattedCorrect,
        yourAnswer: formattedGiven,
        marks: penalty > 0 ? Number((-penalty).toFixed(2)) : 0,
        solution: solutionText,
      });
    }
  }

  const accuracyOf = (correct, incorrect) => {
    const attempted = correct + incorrect;
    return attempted === 0 ? 0 : Number(((100 * correct) / attempted).toFixed(2));
  };

  for (const name of ["aptitude", "subject"]) {
    const s = sections[name];
    const pos = Number(exactTotals[name].pos.toFixed(2));
    const neg = Number(exactTotals[name].neg.toFixed(2));
    s.score = {
      positive: pos,
      negative: neg,
      total: Number((exactTotals[name].pos + exactTotals[name].neg).toFixed(2)),
    };
    s.accuracy = accuracyOf(s.correctedQuestions.length, s.incorrectQuestions.length);
  }

  const totalPos = exactTotals.aptitude.pos + exactTotals.subject.pos;
  const totalNeg = exactTotals.aptitude.neg + exactTotals.subject.neg;
  const rawTotal = totalPos + totalNeg;
  const score = {
    positive: Number(totalPos.toFixed(2)),
    negative: Number(totalNeg.toFixed(2)),
    total: Number(Math.max(rawTotal, 0).toFixed(2)),
  };

  const accuracy = accuracyOf(
    sections.aptitude.correctedQuestions.length + sections.subject.correctedQuestions.length,
    sections.aptitude.incorrectQuestions.length + sections.subject.incorrectQuestions.length
  );

  // Normalize score onto a 100-mark GATE scale for rank band estimation (identical on 100-mark papers)
  const normalizedForRank =
    maxPossibleMarks > 0 ? (score.total / maxPossibleMarks) * 100 : score.total;

  let gateRank = "Not Ranked";
  const rankTable = RANK_RANGES[domainId] || [];
  for (const range of rankTable) {
    if (normalizedForRank >= range.minScore) {
      gateRank = range.rankRange;
      break;
    }
  }

  return {
    attemptId,
    aptitude: sections.aptitude,
    subject: sections.subject,
    gateRank,
    score,
    accuracy,
    maxPossibleMarks,
  };
}

/**
 * Evaluates a submitted/expired attempt idempotently, stores the `reports` row,
 * marks `test_attempts.status = 'evaluated'`, and returns the saved report.
 */
export async function evaluateAndStoreAttempt(attempt, { forceRecompute = false, profile = null } = {}) {
  const supabase = getSupabaseAdmin();

  if (!forceRecompute) {
    const { data: existingReport, error: reportErr } = await supabase
      .from("reports")
      .select("*")
      .eq("attemptId", attempt.id)
      .maybeSingle();
    if (reportErr) throw reportErr;
    if (existingReport) {
      if (attempt.status !== "evaluated") {
        await supabase
          .from("test_attempts")
          .update({ status: "evaluated" })
          .eq("id", attempt.id);
      }
      return existingReport;
    }
  }

  let { data: allQuestions, error: qErr } = await supabase
    .from("questions")
    .select(
      "id, questionId, domainId, packId, testId, section, type, questionText, diagramLink, options, correctAnswers, marks, negativeMarks, difficulty, solution"
    )
    .eq("packId", attempt.packId)
    .eq("testId", attempt.testId)
    .eq("domainId", attempt.domainId)
    .order("createdAt", { ascending: true });
  if (qErr && (qErr.code === "42703" || String(qErr.message || "").includes("solution"))) {
    const fallbackRes = await supabase
      .from("questions")
      .select(
        "id, questionId, domainId, packId, testId, section, type, questionText, diagramLink, options, correctAnswers, marks, negativeMarks, difficulty"
      )
      .eq("packId", attempt.packId)
      .eq("testId", attempt.testId)
      .eq("domainId", attempt.domainId)
      .order("createdAt", { ascending: true });
    allQuestions = fallbackRes.data;
    qErr = fallbackRes.error;
  }
  if (qErr) throw qErr;

  const computed = computeGateReport(
    attempt.id,
    attempt.domainId,
    attempt.responses || {},
    allQuestions || []
  );

  const { data: report, error: insertErr } = await supabase
    .from("reports")
    .upsert(
      {
        attemptId: attempt.id,
        aptitude: computed.aptitude,
        subject: computed.subject,
        gateRank: computed.gateRank,
        score: computed.score,
        accuracy: computed.accuracy,
      },
      { onConflict: "attemptId", ignoreDuplicates: false }
    )
    .select()
    .single();
  if (insertErr) throw insertErr;

  const { error: updErr } = await supabase
    .from("test_attempts")
    .update({ status: "evaluated" })
    .eq("id", attempt.id);
  if (updErr) throw updErr;

  if (profile) {
    void dispatchWebhooks("test.completed", {
      attemptId: attempt.id,
      userId: profile.id,
      name: profile.name,
      email: profile.email,
      branch: profile.branch,
      domainId: attempt.domainId,
      packId: attempt.packId,
      testId: attempt.testId,
      score: computed.score,
      accuracy: computed.accuracy,
      gateRank: computed.gateRank,
    });
  }

  return report;
}
