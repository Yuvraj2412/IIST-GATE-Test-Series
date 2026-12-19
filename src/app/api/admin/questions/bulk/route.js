import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/libs/supabase/admin";
import { requireProfile, ADMIN_ROLES } from "@/libs/supabase/server";
import { DEMO_ECE_QUESTIONS } from "@/data/demoQuestions";

export const dynamic = "force-dynamic";

const VALID_DOMAINS = new Set(["ECE", "Aerospace", "Mechanical"]);
const VALID_PACKS = new Set(["Pack 1", "Pack 2"]);
const VALID_TESTS = new Set(["Test 1", "Test 2", "Test 3"]);
const VALID_SECTIONS = new Set(["aptitude", "subject"]);
const VALID_TYPES = new Set(["MCQ_SINGLE", "MCQ_MULTIPLE", "NUMERICAL"]);
const VALID_DIFFICULTIES = new Set(["easy", "medium", "hard"]);

/** RFC-4180 compliant CSV parser handling quoted fields, commas, and embedded newlines. */
function parseCsv(csvText) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const input = String(csvText || "").replace(/^\uFEFF/, "");

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        i++;
      } else if (ch === "\n" || ch === "\r") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else {
        field += ch;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const nonEmpty = rows.filter((r) => r.some((cell) => String(cell || "").trim() !== ""));
  if (nonEmpty.length < 2) return [];

  const headers = nonEmpty[0].map((h) => String(h || "").trim());
  return nonEmpty.slice(1).map((cells) => {
    const obj = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = cells[idx] !== undefined ? String(cells[idx]).trim() : "";
    });
    return obj;
  });
}

function normalizeDomain(raw) {
  const val = String(raw || "").trim();
  const lower = val.toLowerCase();
  if (lower === "ece" || lower.includes("electronics")) return "ECE";
  if (lower === "aerospace" || lower === "ae") return "Aerospace";
  if (lower === "mechanical" || lower === "me") return "Mechanical";
  return val;
}

function normalizePack(raw) {
  const val = String(raw || "").trim();
  const m = val.match(/pack\s*(\d+)/i) || val.match(/^(\d+)$/);
  if (m && (m[1] === "1" || m[1] === "2")) return `Pack ${m[1]}`;
  return val;
}

function normalizeTest(raw) {
  const val = String(raw || "").trim();
  const m = val.match(/test\s*(\d+)/i) || val.match(/^(\d+)$/);
  if (m && ["1", "2", "3"].includes(m[1])) return `Test ${m[1]}`;
  return val;
}

function normalizeType(raw) {
  const val = String(raw || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (val === "MCQ" || val === "SCQ" || val === "SINGLE") return "MCQ_SINGLE";
  if (val === "MSQ" || val === "MULTIPLE") return "MCQ_MULTIPLE";
  if (val === "NAT" || val === "NUM" || val === "NUMERIC") return "NUMERICAL";
  return val;
}

function normalizeQuestionRow(raw, idx, uploadedBy) {
  const rowLabel = `Row ${idx + 1}`;
  const questionId = String(raw.questionId || raw.question_id || raw.id || "").trim();
  const domainId = normalizeDomain(raw.domainId || raw.domain || raw.branch);
  const packId = normalizePack(raw.packId || raw.pack);
  const testId = normalizeTest(raw.testId || raw.test);
  const section = String(raw.section || "subject").trim().toLowerCase();
  const type = normalizeType(raw.type || "MCQ_SINGLE");
  const questionText = String(raw.questionText || raw.question_text || raw.question || "").trim();
  const diagramLink = String(raw.diagramLink || raw.diagram_link || raw.diagram || "").trim() || null;
  const difficulty = String(raw.difficulty || "medium").trim().toLowerCase();
  const marks = Number(raw.marks);

  if (!questionId) return { error: `${rowLabel}: missing questionId.` };
  if (!VALID_DOMAINS.has(domainId)) {
    return { error: `${rowLabel} (${questionId}): invalid domainId "${domainId}" (use ECE, Aerospace, or Mechanical).` };
  }
  if (!VALID_PACKS.has(packId)) {
    return { error: `${rowLabel} (${questionId}): invalid packId "${packId}" (use Pack 1 or Pack 2).` };
  }
  if (!VALID_TESTS.has(testId)) {
    return { error: `${rowLabel} (${questionId}): invalid testId "${testId}" (use Test 1, Test 2, or Test 3).` };
  }
  if (!VALID_SECTIONS.has(section)) {
    return { error: `${rowLabel} (${questionId}): invalid section "${section}" (use aptitude or subject).` };
  }
  if (!VALID_TYPES.has(type)) {
    return { error: `${rowLabel} (${questionId}): invalid type "${type}" (use MCQ_SINGLE, MCQ_MULTIPLE, or NUMERICAL).` };
  }
  if (!questionText) return { error: `${rowLabel} (${questionId}): missing questionText.` };
  if (!Number.isFinite(marks) || marks <= 0) {
    return { error: `${rowLabel} (${questionId}): marks must be a positive number (e.g. 1 or 2).` };
  }

  // Parse options (array in JSON, or optionA..optionD columns in CSV)
  let options = [];
  if (type !== "NUMERICAL") {
    if (Array.isArray(raw.options)) {
      options = raw.options
        .map((opt, i) => ({
          optionId: String(opt?.optionId || String.fromCharCode(97 + i)).trim().toLowerCase(),
          optionText: String(opt?.optionText || "").trim(),
          optionImage: String(opt?.optionImage || "").trim(),
        }))
        .filter((o) => o.optionText || o.optionImage);
    } else if (typeof raw.options === "string" && raw.options.trim().startsWith("[")) {
      try {
        const parsed = JSON.parse(raw.options);
        if (Array.isArray(parsed)) {
          options = parsed
            .map((opt, i) => ({
              optionId: String(opt?.optionId || String.fromCharCode(97 + i)).trim().toLowerCase(),
              optionText: String(opt?.optionText || "").trim(),
              optionImage: String(opt?.optionImage || "").trim(),
            }))
            .filter((o) => o.optionText || o.optionImage);
        }
      } catch {
        return { error: `${rowLabel} (${questionId}): options JSON string is malformed.` };
      }
    } else {
      for (const letter of ["A", "B", "C", "D", "E"]) {
        const textVal = raw[`option${letter}`] ?? raw[`option_${letter.toLowerCase()}`] ?? raw[letter.toLowerCase()];
        const imgVal = raw[`option${letter}Image`] ?? raw[`option_${letter.toLowerCase()}_image`] ?? "";
        if ((textVal && String(textVal).trim()) || (imgVal && String(imgVal).trim())) {
          options.push({
            optionId: letter.toLowerCase(),
            optionText: String(textVal || "").trim(),
            optionImage: String(imgVal || "").trim(),
          });
        }
      }
    }

    if (options.length < 2) {
      return { error: `${rowLabel} (${questionId}): ${type} must have at least 2 options.` };
    }
  }

  // Parse correctAnswers
  const rawAns = raw.correctAnswers ?? raw.correct_answers ?? raw.correctAnswer ?? raw.answer;
  let correctAnswers = [];
  if (Array.isArray(rawAns)) {
    correctAnswers = rawAns.map((v) => String(v ?? "").trim()).filter(Boolean);
  } else if (rawAns !== undefined && rawAns !== null && String(rawAns).trim() !== "") {
    const str = String(rawAns).trim();
    if (type === "NUMERICAL") {
      correctAnswers = [str];
    } else {
      correctAnswers = str
        .split(/[;|,]+/)
        .map((v) => v.trim().toLowerCase())
        .filter(Boolean);
    }
  }

  if (correctAnswers.length === 0) {
    return { error: `${rowLabel} (${questionId}): missing correctAnswers.` };
  }

  // Default official GATE negative marking when omitted
  let negativeMarks = 0;
  const rawNeg = raw.negativeMarks ?? raw.negative_marks;
  if (rawNeg !== undefined && rawNeg !== null && String(rawNeg).trim() !== "") {
    negativeMarks = Number(rawNeg);
    if (!Number.isFinite(negativeMarks) || negativeMarks < 0) negativeMarks = 0;
  } else if (type === "MCQ_SINGLE") {
    negativeMarks = Number((marks / 3).toFixed(2));
  }

    const solution = String(raw.solution || raw.explanation || "").trim() || null;

    return {
      record: {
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
        difficulty: VALID_DIFFICULTIES.has(difficulty) ? difficulty : "medium",
        uploadedBy,
        ...(solution ? { solution } : {}),
      },
    };
}

/** GET /api/admin/questions/bulk — returns question bank summary by (domainId, packId, testId). */
export async function GET() {
  const { response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("questions")
      .select("questionId, domainId, packId, testId, section, type, marks");
    if (error) throw error;

    const groups = new Map();
    for (const q of data || []) {
      const key = `${q.domainId}__${q.packId}__${q.testId}`;
      if (!groups.has(key)) {
        groups.set(key, {
          domainId: q.domainId,
          packId: q.packId,
          testId: q.testId,
          totalQuestions: 0,
          aptitudeCount: 0,
          subjectCount: 0,
          totalMarks: 0,
        });
      }
      const g = groups.get(key);
      g.totalQuestions += 1;
      if (q.section === "aptitude") g.aptitudeCount += 1;
      else g.subjectCount += 1;
      g.totalMarks += Number(q.marks || 0);
    }

    return NextResponse.json(
      {
        totalQuestions: (data || []).length,
        papers: Array.from(groups.values()).sort((a, b) =>
          `${a.domainId}${a.packId}${a.testId}`.localeCompare(`${b.domainId}${b.packId}${b.testId}`)
        ),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error summarizing question bank:", error);
    return NextResponse.json({ error: "Failed to load question bank summary." }, { status: 500 });
  }
}

/** POST /api/admin/questions/bulk — imports CSV/JSON questions or seeds demo mock test. */
export async function POST(req) {
  const { profile, response } = await requireProfile({ roles: ADMIN_ROLES });
  if (response) return response;

  try {
    const body = await req.json();
    const upsert = body.upsert !== false;

    let rawItems = [];
    if (body.action === "seed-demo") {
      rawItems = DEMO_ECE_QUESTIONS;
    } else if (body.format === "csv" || typeof body.csvText === "string") {
      rawItems = parseCsv(body.csvText || "");
      if (rawItems.length === 0) {
        return NextResponse.json(
          { error: "CSV must contain a header row and at least one question row." },
          { status: 400 }
        );
      }
    } else if (Array.isArray(body.questions)) {
      rawItems = body.questions;
    } else if (typeof body.jsonText === "string") {
      const parsed = JSON.parse(body.jsonText);
      rawItems = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : [];
    } else {
      return NextResponse.json(
        { error: "Provide a JSON array of questions or CSV text to import." },
        { status: 400 }
      );
    }

    if (rawItems.length === 0) {
      return NextResponse.json({ error: "No questions found in the submitted payload." }, { status: 400 });
    }

    const validRecords = [];
    const errors = [];
    const seenIds = new Set();

    rawItems.forEach((item, idx) => {
      const normalized = normalizeQuestionRow(item, idx, profile.email);
      if (normalized.error) {
        errors.push(normalized.error);
      } else if (seenIds.has(normalized.record.questionId)) {
        errors.push(`Row ${idx + 1}: duplicate questionId "${normalized.record.questionId}" inside upload.`);
      } else {
        seenIds.add(normalized.record.questionId);
        validRecords.push(normalized.record);
      }
    });

    if (validRecords.length === 0) {
      return NextResponse.json(
        { error: "No valid questions to import.", errors, importedCount: 0 },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const writeRows = async (rows) => {
      if (upsert) {
        return supabase
          .from("questions")
          .upsert(rows, { onConflict: "questionId", ignoreDuplicates: false })
          .select("id, questionId");
      }
      return supabase.from("questions").insert(rows).select("id, questionId");
    };

    let res = await writeRows(validRecords);
    if (
      res.error &&
      (res.error.code === "PGRST204" ||
        res.error.code === "42703" ||
        String(res.error.message || "").includes("solution"))
    ) {
      const stripped = validRecords.map(({ solution, ...rest }) => rest);
      res = await writeRows(stripped);
    }

    const dbError = res.error;
    const savedRows = res.data || [];

    if (dbError) {
      if (dbError.code === "23505") {
        return NextResponse.json(
          {
            error:
              "One or more Question IDs already exist in Supabase. Enable 'Update existing Question IDs (Upsert)' to overwrite them.",
            errors,
          },
          { status: 409 }
        );
      }
      throw dbError;
    }

    return NextResponse.json(
      {
        message: `Successfully imported ${savedRows.length} question(s).`,
        importedCount: savedRows.length,
        skippedCount: errors.length,
        errors,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in bulk question import:", error);
    return NextResponse.json(
      { error: error.message || "Failed to import questions." },
      { status: 500 }
    );
  }
}
