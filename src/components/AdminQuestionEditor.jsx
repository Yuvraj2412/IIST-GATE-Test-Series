"use client";
import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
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

export default function AdminQuestionEditor({ selectedPaper, onQuestionsChanged }) {
  const [domainFilter, setDomainFilter] = useState("ECE");
  const [packFilter, setPackFilter] = useState("Pack 1");
  const [testFilter, setTestFilter] = useState("Test 1");
  const [searchQuery, setSearchQuery] = useState("");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [brokenDiagrams, setBrokenDiagrams] = useState({});

  useEffect(() => {
    if (selectedPaper?.domainId) {
      setDomainFilter(selectedPaper.domainId);
      setPackFilter(selectedPaper.packId || "ALL");
      setTestFilter(selectedPaper.testId || "ALL");
    }
  }, [selectedPaper]);

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        domainId: domainFilter,
        packId: packFilter,
        testId: testFilter,
      });
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      const res = await fetch(`/api/admin/questions/manage?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load questions.");
      setQuestions(json.questions || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [domainFilter, packFilter, testFilter, searchQuery]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  const startEdit = (q) => {
    setEditingId(q.id);
    setEditForm({
      id: q.id,
      questionId: q.questionId,
      domainId: q.domainId || "ECE",
      packId: q.packId || "Pack 1",
      testId: q.testId || "Test 1",
      section: q.section || "subject",
      type: q.type || "MCQ_SINGLE",
      questionText: q.questionText || "",
      diagramLink: q.diagramLink || "",
      options: Array.isArray(q.options)
        ? q.options.map((o, idx) => ({
            optionId: o.optionId || String.fromCharCode(97 + idx),
            optionText: o.optionText || "",
            optionImage: o.optionImage || "",
          }))
        : [],
      correctAnswersInput: Array.isArray(q.correctAnswers)
        ? q.correctAnswers.join(", ")
        : String(q.correctAnswers || ""),
      marks: q.marks ?? 1,
      negativeMarks: q.negativeMarks ?? 0.33,
      difficulty: q.difficulty || "medium",
      solution: q.solution || "",
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editForm) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/questions/manage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editForm.id,
          questionId: editForm.questionId,
          domainId: editForm.domainId,
          packId: editForm.packId,
          testId: editForm.testId,
          section: editForm.section,
          type: editForm.type,
          questionText: editForm.questionText,
          diagramLink: editForm.diagramLink,
          options: editForm.options,
          correctAnswers: editForm.correctAnswersInput,
          marks: Number(editForm.marks),
          negativeMarks: editForm.type === "MCQ_SINGLE" ? Number(editForm.negativeMarks) : 0,
          difficulty: editForm.difficulty,
          solution: editForm.solution,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update question.");
      toast.success(json.message || "Question updated!");
      setBrokenDiagrams((prev) => ({ ...prev, [editForm.id]: false }));
      setEditingId(null);
      setEditForm(null);
      await fetchQuestions();
      if (onQuestionsChanged) onQuestionsChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuestion = async (q) => {
    if (!window.confirm(`Delete question ${q.questionId}? This cannot be undone.`)) return;
    try {
      const res = await fetch(
        `/api/admin/questions/manage?id=${encodeURIComponent(q.id)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete question.");
      toast.success(`Deleted ${q.questionId}.`);
      await fetchQuestions();
      if (onQuestionsChanged) onQuestionsChanged();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-neutral-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold">
              Browse &amp; Edit Existing Questions ({questions.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Fix wrong options, correct answers, broken diagrams (paste URL, upload image file, or
              remove), or worked solutions directly below.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchQuestions}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 transition"
          >
            ↻ Reload Paper
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-xs sm:text-sm"
          >
            <option value="ALL">All Branches</option>
            <option value="ECE">ECE</option>
            <option value="Aerospace">Aerospace</option>
            <option value="Mechanical">Mechanical</option>
          </select>
          <select
            value={packFilter}
            onChange={(e) => setPackFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-xs sm:text-sm"
          >
            <option value="ALL">All Packs</option>
            <option value="Pack 1">Pack 1</option>
            <option value="Pack 2">Pack 2</option>
          </select>
          <select
            value={testFilter}
            onChange={(e) => setTestFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-xs sm:text-sm"
          >
            <option value="ALL">All Tests</option>
            <option value="Test 1">Test 1</option>
            <option value="Test 2">Test 2</option>
            <option value="Test 3">Test 3</option>
          </select>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Question ID or text..."
            className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-xs sm:text-sm"
          />
        </div>
      </div>

      <div className="divide-y divide-slate-200 dark:divide-neutral-800 max-h-[760px] overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="p-8 text-center text-xs sm:text-sm text-slate-500">
            Loading questions...
          </div>
        ) : questions.length === 0 ? (
          <div className="p-8 text-center text-xs sm:text-sm text-slate-500">
            No questions match the selected paper filter.
          </div>
        ) : (
          questions.map((q, qIdx) => {
            const isEditing = editingId === q.id && editForm;
            const correctSet = new Set(
              (Array.isArray(q.correctAnswers) ? q.correctAnswers : []).map((a) =>
                String(a).trim().toLowerCase()
              )
            );

            return (
              <div key={q.id} className="p-4 sm:p-5 space-y-3">
                {/* Question Row Header */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-500">Q{qIdx + 1}.</span>
                    <code className="px-2 py-0.5 rounded bg-slate-100 dark:bg-neutral-800 font-mono font-bold text-slate-800 dark:text-neutral-200">
                      {q.questionId}
                    </code>
                    <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300 font-semibold uppercase text-[11px]">
                      {q.domainId} · {q.packId} · {q.testId}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 font-semibold uppercase text-[11px]">
                      {q.section} · {q.type}
                    </span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      +{q.marks} / -{q.negativeMarks || 0}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isEditing ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditForm(null);
                        }}
                        className="px-3 py-1.5 rounded-md text-xs font-semibold border border-slate-300 dark:border-neutral-700 hover:bg-slate-100 dark:hover:bg-neutral-800 transition"
                      >
                        Cancel
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEdit(q)}
                        className="px-3 py-1.5 rounded-md text-xs font-semibold bg-[#0f4c81] hover:bg-[#0a3963] text-white transition"
                      >
                        ✎ Edit Question
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q)}
                      className="px-2.5 py-1.5 rounded-md text-xs font-semibold border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {!isEditing ? (
                  <div className="space-y-2.5 text-xs sm:text-sm">
                    <div
                      className="text-slate-800 dark:text-neutral-100 leading-relaxed"
                      dangerouslySetInnerHTML={renderMathHtml(q.questionText)}
                    />

                    {q.diagramLink && (
                      <div className="pt-1">
                        {brokenDiagrams[q.id] ? (
                          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-300 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200 text-xs font-semibold">
                            <span>⚠ Diagram failed to load! Click &ldquo;Edit Question&rdquo; to upload or fix image.</span>
                          </div>
                        ) : (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={q.diagramLink}
                            alt={`Diagram for ${q.questionId}`}
                            onError={() =>
                              setBrokenDiagrams((prev) => ({ ...prev, [q.id]: true }))
                            }
                            className="max-h-40 w-auto rounded border border-slate-200 bg-white p-1"
                          />
                        )}
                      </div>
                    )}

                    {Array.isArray(q.options) && q.options.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {q.options.map((opt) => {
                          const isCorrect = correctSet.has(
                            String(opt.optionId || "").trim().toLowerCase()
                          );
                          return (
                            <div
                              key={opt.optionId}
                              className={`px-3 py-2 rounded-lg border text-xs flex items-start gap-2 ${
                                isCorrect
                                  ? "bg-emerald-50 border-emerald-300 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-700 dark:text-emerald-200 font-semibold"
                                  : "bg-slate-50 border-slate-200 text-slate-700 dark:bg-[#13151b] dark:border-neutral-800 dark:text-neutral-300"
                              }`}
                            >
                              <span className="font-mono font-bold uppercase">
                                ({opt.optionId})
                              </span>
                              <div className="space-y-1 flex-1">
                                <div dangerouslySetInnerHTML={renderMathHtml(opt.optionText)} />
                                {opt.optionImage && (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={opt.optionImage}
                                    alt={`Option ${opt.optionId}`}
                                    className="max-h-20 w-auto rounded border border-slate-200 bg-white p-0.5"
                                  />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <p className="text-xs text-slate-500">
                      Correct Answer:{" "}
                      <code className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {Array.isArray(q.correctAnswers) ? q.correctAnswers.join(", ") : ""}
                      </code>
                    </p>
                  </div>
                ) : (
                  /* INLINE QUESTION & DIAGRAM EDITOR */
                  <form
                    onSubmit={handleSaveEdit}
                    className="rounded-xl border border-sky-300 dark:border-sky-700/70 bg-sky-50/40 dark:bg-[#11151e] p-4 space-y-4"
                  >
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                      <div>
                        <label className="block font-semibold mb-1">Section</label>
                        <select
                          value={editForm.section}
                          onChange={(e) =>
                            setEditForm({ ...editForm, section: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417]"
                        >
                          <option value="aptitude">Aptitude</option>
                          <option value="subject">Subject</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Type</label>
                        <select
                          value={editForm.type}
                          onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417]"
                        >
                          <option value="MCQ_SINGLE">MCQ_SINGLE</option>
                          <option value="MCQ_MULTIPLE">MCQ_MULTIPLE</option>
                          <option value="NUMERICAL">NUMERICAL</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Marks</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editForm.marks}
                          onChange={(e) => setEditForm({ ...editForm, marks: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417]"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Neg. Marks</label>
                        <input
                          type="number"
                          step="0.01"
                          disabled={editForm.type !== "MCQ_SINGLE"}
                          value={editForm.type === "MCQ_SINGLE" ? editForm.negativeMarks : 0}
                          onChange={(e) =>
                            setEditForm({ ...editForm, negativeMarks: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] disabled:opacity-50"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Difficulty</label>
                        <select
                          value={editForm.difficulty}
                          onChange={(e) =>
                            setEditForm({ ...editForm, difficulty: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417]"
                        >
                          <option value="easy">Easy</option>
                          <option value="medium">Medium</option>
                          <option value="hard">Hard</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Question Statement (Supports $...$ LaTeX)
                      </label>
                      <textarea
                        rows={3}
                        required
                        value={editForm.questionText}
                        onChange={(e) =>
                          setEditForm({ ...editForm, questionText: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-xs sm:text-sm"
                      />
                    </div>

                    {/* Diagram Fixer */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="block text-xs font-semibold">
                          Diagram URL or Upload Replacement Image
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="px-2.5 py-1 rounded text-xs font-semibold bg-[#0f4c81] hover:bg-[#0a3963] text-white cursor-pointer transition">
                            Upload Image File
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                  const dataUrl = await fileToCompressedDataUrl(file);
                                  setEditForm((prev) => ({ ...prev, diagramLink: dataUrl }));
                                  toast.success("Diagram loaded! Click Save Question to update.");
                                } catch (err) {
                                  toast.error(err.message);
                                }
                              }}
                            />
                          </label>
                          {editForm.diagramLink && (
                            <button
                              type="button"
                              onClick={() => setEditForm({ ...editForm, diagramLink: "" })}
                              className="px-2.5 py-1 rounded text-xs font-semibold border border-rose-300 text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300"
                            >
                              Clear Diagram
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        type="text"
                        value={editForm.diagramLink}
                        onChange={(e) =>
                          setEditForm({ ...editForm, diagramLink: e.target.value })
                        }
                        placeholder="https://... (leave empty for no diagram)"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-xs font-mono"
                      />
                      {editForm.diagramLink && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={editForm.diagramLink}
                          alt="Updated diagram preview"
                          className="max-h-44 w-auto rounded border border-slate-200 bg-white p-1"
                        />
                      )}
                    </div>

                    {/* Options Editor */}
                    {editForm.type !== "NUMERICAL" && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-semibold">Options</label>
                          <button
                            type="button"
                            onClick={() =>
                              setEditForm({
                                ...editForm,
                                options: [
                                  ...editForm.options,
                                  {
                                    optionId: String.fromCharCode(97 + editForm.options.length),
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

                        {editForm.options.map((opt, idx) => (
                          <div
                            key={idx}
                            className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white dark:bg-[#141417] p-2.5 rounded-lg border border-slate-200 dark:border-neutral-800"
                          >
                            <input
                              type="text"
                              value={opt.optionId}
                              onChange={(e) => {
                                const next = [...editForm.options];
                                next[idx] = { ...next[idx], optionId: e.target.value };
                                setEditForm({ ...editForm, options: next });
                              }}
                              className="w-12 px-2 py-1 rounded border border-slate-300 dark:border-neutral-700 text-xs font-mono font-bold text-center"
                            />
                            <input
                              type="text"
                              value={opt.optionText}
                              onChange={(e) => {
                                const next = [...editForm.options];
                                next[idx] = { ...next[idx], optionText: e.target.value };
                                setEditForm({ ...editForm, options: next });
                              }}
                              placeholder={`Option ${opt.optionId} text`}
                              className="flex-1 px-2.5 py-1 rounded border border-slate-300 dark:border-neutral-700 text-xs sm:text-sm bg-transparent"
                            />
                            <input
                              type="text"
                              value={opt.optionImage || ""}
                              onChange={(e) => {
                                const next = [...editForm.options];
                                next[idx] = { ...next[idx], optionImage: e.target.value };
                                setEditForm({ ...editForm, options: next });
                              }}
                              placeholder="Option image URL (optional)"
                              className="sm:w-48 px-2.5 py-1 rounded border border-slate-200 dark:border-neutral-700 text-xs font-mono bg-transparent"
                            />
                            {editForm.options.length > 2 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditForm({
                                    ...editForm,
                                    options: editForm.options.filter((_, i) => i !== idx),
                                  })
                                }
                                className="text-xs font-semibold text-rose-600 hover:underline"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Correct Answer(s) *{" "}
                          <span className="font-normal text-slate-500">
                            (e.g. <code>b</code>, <code>a, c</code>, or <code>4.9-5.1</code>)
                          </span>
                        </label>
                        <input
                          type="text"
                          required
                          value={editForm.correctAnswersInput}
                          onChange={(e) =>
                            setEditForm({ ...editForm, correctAnswersInput: e.target.value })
                          }
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-xs font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Step-by-Step Solution (Optional)
                        </label>
                        <input
                          type="text"
                          value={editForm.solution}
                          onChange={(e) =>
                            setEditForm({ ...editForm, solution: e.target.value })
                          }
                          placeholder="Worked explanation / formula..."
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditForm(null);
                        }}
                        className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700 hover:bg-slate-100 dark:hover:bg-neutral-800 transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-60"
                      >
                        {saving ? "Saving..." : "✓ Save Question"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
