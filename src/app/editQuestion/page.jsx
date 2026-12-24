"use client";
import Navbar from "@/components/Navbar.jsx";
import Footer from "@/components/Footer";
import { useAuthState } from "@/libs/supabase/authClient";
import toast from "react-hot-toast";
import { useEffect, useState, useCallback } from "react";
import Loader from "@/components/Loader";
import Link from "next/link";
import { renderMathHtml } from "@/utils/renderMathText";

function fileToCompressedDataUrl(file, maxWidth = 1100) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      if (file.type === "image/svg+xml" || file.size <= 140 * 1024) {
        resolve(dataUrl);
        return;
      }
      const img = new window.Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function EditQuestionPage() {
  const [user, authLoading] = useAuthState();
  const [userRole, setUserRole] = useState(null);
  const [questionId, setQuestionId] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [diagramBroken, setDiagramBroken] = useState(false);
  const [form, setForm] = useState(null);

  useEffect(() => {
    const fetchRole = async () => {
      if (!user) {
        if (!authLoading) setUserRole("guest");
        return;
      }
      try {
        const res = await fetch("/api/getUser", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user.uid }),
        });
        const json = await res.json();
        setUserRole(res.ok && json?.user?.role ? json.user.role : "guest");
      } catch {
        setUserRole("guest");
      }
    };
    fetchRole();
  }, [user, authLoading]);

  const loadQuestionById = useCallback(async (qId) => {
    const clean = String(qId || "").trim();
    if (!clean) {
      toast.error("Please enter a Question ID.");
      return;
    }
    setLoading(true);
    setDiagramBroken(false);
    try {
      const res = await fetch("/api/fetchQuestionById", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: clean }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Question not found.");
      setForm({
        id: json.id || json._id,
        questionId: json.questionId,
        domainId: json.domainId || "ECE",
        packId: json.packId || "Pack 1",
        testId: json.testId || "Test 1",
        section: json.section || "subject",
        type: json.type || "MCQ_SINGLE",
        questionText: json.questionText || "",
        diagramLink: json.diagramLink || "",
        options: Array.isArray(json.options)
          ? json.options.map((o, i) => ({
              optionId: o.optionId || String.fromCharCode(97 + i),
              optionText: o.optionText || "",
              optionImage: o.optionImage || "",
            }))
          : [],
        correctAnswersInput: Array.isArray(json.correctAnswers)
          ? json.correctAnswers.join(", ")
          : String(json.correctAnswers || ""),
        marks: json.marks ?? 1,
        negativeMarks: json.negativeMarks ?? 0.33,
        difficulty: json.difficulty || "medium",
        solution: json.solution || "",
      });
    } catch (err) {
      toast.error(err.message || "Failed to fetch question.");
      setForm(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (userRole === "admin" || userRole === "testAdmin") {
      const paramId = new URLSearchParams(window.location.search).get("id");
      if (paramId) {
        setQuestionId(paramId);
        loadQuestionById(paramId);
      }
    }
  }, [userRole, loadQuestionById]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/questions/manage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id,
          questionId: form.questionId,
          domainId: form.domainId,
          packId: form.packId,
          testId: form.testId,
          section: form.section,
          type: form.type,
          questionText: form.questionText,
          diagramLink: form.diagramLink,
          options: form.options,
          correctAnswers: form.correctAnswersInput,
          marks: Number(form.marks),
          negativeMarks: form.type === "MCQ_SINGLE" ? Number(form.negativeMarks) : 0,
          difficulty: form.difficulty,
          solution: form.solution,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update question.");
      toast.success(json.message || "Question updated!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!userRole) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-black">
        <Navbar />
        <div className="flex-1 flex items-center justify-center py-20">
          <Loader />
        </div>
        <Footer />
      </div>
    );
  }

  if (userRole !== "admin" && userRole !== "testAdmin") {
    return (
      <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-black text-slate-900 dark:text-neutral-100">
        <Navbar />
        <div className="flex-1 flex items-center justify-center px-4 py-20">
          <div className="max-w-md w-full bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 p-8 text-center space-y-4 shadow-sm">
            <p className="text-base font-bold">
              You are <span className="text-rose-600">NOT</span> allowed to edit questions.
            </p>
            <p className="text-sm text-slate-600 dark:text-neutral-400">
              Please{" "}
              <Link
                className="text-[#0f4c81] dark:text-sky-400 hover:underline font-semibold"
                href="/sign-in?next=%2FeditQuestion"
              >
                sign in
              </Link>{" "}
              with an Admin account.
            </p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-black text-slate-900 dark:text-neutral-100">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <Link href="/admin" className="hover:underline text-[#0f4c81] dark:text-sky-400 font-semibold">
                ← Back to Admin Console
              </Link>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
              Edit Existing Question &amp; Diagram
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Fix question statements, broken diagrams, options, correct answers, or worked solutions.
            </p>
          </div>
        </div>

        {/* Lookup Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadQuestionById(questionId);
          }}
          className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 p-4 sm:p-5 flex flex-col sm:flex-row gap-3 shadow-sm"
        >
          <input
            type="text"
            value={questionId}
            onChange={(e) => setQuestionId(e.target.value)}
            placeholder="Enter Question ID (e.g. ECE-P1-T1-GA01)"
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm font-mono"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#0f4c81] hover:bg-[#0a3963] transition disabled:opacity-60"
          >
            {loading ? "Loading..." : "Fetch Question"}
          </button>
        </form>

        {form && (
          <form
            onSubmit={handleSave}
            className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 p-5 sm:p-7 shadow-sm space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-neutral-800">
              <div>
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-300">
                  {form.questionId}
                </span>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-60"
              >
                {saving ? "Saving Changes..." : "✓ Save All Changes"}
              </button>
            </div>

            {/* Paper & Type Metadata */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Section</label>
                <select
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                >
                  <option value="aptitude">General Aptitude</option>
                  <option value="subject">Core Subject</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Question Type</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                >
                  <option value="MCQ_SINGLE">MCQ (Single Correct)</option>
                  <option value="MCQ_MULTIPLE">MSQ (Multiple Select)</option>
                  <option value="NUMERICAL">NAT (Numerical)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Marks</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.marks}
                  onChange={(e) => setForm({ ...form, marks: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Negative Marks</label>
                <input
                  type="number"
                  step="0.01"
                  disabled={form.type !== "MCQ_SINGLE"}
                  value={form.type === "MCQ_SINGLE" ? form.negativeMarks : 0}
                  onChange={(e) => setForm({ ...form, negativeMarks: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm disabled:opacity-50"
                />
              </div>
            </div>

            {/* Question Statement + Live KaTeX Preview */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Question Text (Supports $...$ LaTeX Math)
              </label>
              <textarea
                rows={4}
                required
                value={form.questionText}
                onChange={(e) => setForm({ ...form, questionText: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
              />
              <div className="rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-[#13151b] p-3.5 text-sm">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Live Math Preview
                </p>
                <div dangerouslySetInnerHTML={renderMathHtml(form.questionText)} />
              </div>
            </div>

            {/* Diagram Link + Direct File Upload + Broken Image Detector */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Question Diagram (URL or Upload Image)
                </label>
                <div className="flex items-center gap-2">
                  <label className="px-3 py-1 rounded-md text-xs font-semibold bg-[#0f4c81] hover:bg-[#0a3963] text-white cursor-pointer transition">
                    Upload Replacement Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await fileToCompressedDataUrl(file);
                          setDiagramBroken(false);
                          setForm((prev) => ({ ...prev, diagramLink: dataUrl }));
                          toast.success("Diagram image loaded — click Save Changes to apply.");
                        } catch (err) {
                          toast.error(err.message);
                        }
                      }}
                    />
                  </label>
                  {form.diagramLink && (
                    <button
                      type="button"
                      onClick={() => {
                        setDiagramBroken(false);
                        setForm({ ...form, diagramLink: "" });
                      }}
                      className="px-2.5 py-1 rounded-md text-xs font-semibold border border-rose-300 text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 transition"
                    >
                      Remove Diagram
                    </button>
                  )}
                </div>
              </div>
              <input
                type="text"
                value={form.diagramLink}
                onChange={(e) => {
                  setDiagramBroken(false);
                  setForm({ ...form, diagramLink: e.target.value });
                }}
                placeholder="https://... (leave blank if question has no diagram)"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-xs font-mono"
              />
              {form.diagramLink && (
                <div className="rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-[#13151b] p-3">
                  {diagramBroken ? (
                    <p className="text-xs font-semibold text-rose-600">
                      ⚠ This diagram URL failed to load! Upload a replacement image above or paste a working URL.
                    </p>
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={form.diagramLink}
                      alt="Diagram preview"
                      onError={() => setDiagramBroken(true)}
                      onLoad={() => setDiagramBroken(false)}
                      className="max-h-60 w-auto rounded border border-slate-200 bg-white p-1"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Options Editor (MCQ / MSQ) */}
            {form.type !== "NUMERICAL" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Options (Text &amp; Optional Option Diagram)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        options: [
                          ...form.options,
                          {
                            optionId: String.fromCharCode(97 + form.options.length),
                            optionText: "",
                            optionImage: "",
                          },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-[#0f4c81] dark:text-sky-400 hover:underline"
                  >
                    + Add Option
                  </button>
                </div>

                {form.options.map((opt, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 dark:border-neutral-800 p-3.5 space-y-2 bg-slate-50/60 dark:bg-[#13151b]"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={opt.optionId}
                        onChange={(e) => {
                          const next = [...form.options];
                          next[idx] = { ...next[idx], optionId: e.target.value };
                          setForm({ ...form, options: next });
                        }}
                        className="w-14 px-2.5 py-1.5 rounded border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-xs font-mono font-bold text-center"
                      />
                      <input
                        type="text"
                        value={opt.optionText}
                        onChange={(e) => {
                          const next = [...form.options];
                          next[idx] = { ...next[idx], optionText: e.target.value };
                          setForm({ ...form, options: next });
                        }}
                        placeholder={`Option ${opt.optionId.toUpperCase()} text`}
                        className="flex-1 px-3 py-1.5 rounded border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                      />
                      {form.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              options: form.options.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-xs font-semibold text-rose-600 hover:underline px-2"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <input
                        type="text"
                        value={opt.optionImage || ""}
                        onChange={(e) => {
                          const next = [...form.options];
                          next[idx] = { ...next[idx], optionImage: e.target.value };
                          setForm({ ...form, options: next });
                        }}
                        placeholder="Optional option image URL"
                        className="flex-1 px-3 py-1.5 rounded border border-slate-200 dark:border-neutral-700 bg-white dark:bg-[#141417] text-xs font-mono"
                      />
                      <label className="px-2.5 py-1.5 rounded text-xs font-semibold border border-slate-300 dark:border-neutral-700 hover:bg-slate-100 dark:hover:bg-neutral-800 cursor-pointer whitespace-nowrap">
                        Upload Option Image
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const dataUrl = await fileToCompressedDataUrl(file, 700);
                            const next = [...form.options];
                            next[idx] = { ...next[idx], optionImage: dataUrl };
                            setForm({ ...form, options: next });
                          }}
                        />
                      </label>
                    </div>
                    {opt.optionImage && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={opt.optionImage}
                        alt={`Option ${opt.optionId}`}
                        className="max-h-28 w-auto rounded border border-slate-200 bg-white p-1"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Correct Answer(s) & Solution */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Correct Answer(s) *{" "}
                  <span className="font-normal normal-case">
                    (e.g. <code>b</code> for MCQ, <code>a, c</code> for MSQ, or <code>4.9-5.1</code> for NAT)
                  </span>
                </label>
                <input
                  type="text"
                  required
                  value={form.correctAnswersInput}
                  onChange={(e) => setForm({ ...form, correctAnswersInput: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm font-mono font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Difficulty
                </label>
                <select
                  value={form.difficulty}
                  onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Worked Step-by-Step Solution (Optional, supports $...$ LaTeX)
              </label>
              <textarea
                rows={3}
                value={form.solution}
                onChange={(e) => setForm({ ...form, solution: e.target.value })}
                placeholder="Explain the derivation / formula used..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-60"
              >
                {saving ? "Saving Changes..." : "✓ Save Question"}
              </button>
            </div>
          </form>
        )}
      </main>

      <Footer />
    </div>
  );
}
