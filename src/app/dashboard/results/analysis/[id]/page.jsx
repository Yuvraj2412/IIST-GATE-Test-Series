"use client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Loader from "@/components/Loader";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState, useEffect, useMemo } from "react";
import useScreenSize from "@/hooks/useMobile";
import { useSearchParams } from "next/navigation";
import style from "@/components/styles/resultsAnalysis.module.css";
import toast from "react-hot-toast";
import { useAuthState } from "@/libs/supabase/authClient";
import "katex/dist/katex.min.css";
import { renderMathHtml } from "@/utils/renderMathText";
import { DEMO_SOLUTIONS_BY_ID } from "@/data/demoQuestions";
import { motion } from "framer-motion";
import { Pie } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);

const useExpandable = (initialState = false) => {
  const [isExpanded, setIsExpanded] = useState(initialState);
  const toggleExpand = () => setIsExpanded((prev) => !prev);
  return { isExpanded, toggleExpand };
};

const ExpandableSection = ({ title, count, variant, defaultOpen = false, children }) => {
  const { isExpanded, toggleExpand } = useExpandable(defaultOpen);

  let themeClasses =
    "bg-neutral-50 border-slate-200 text-slate-900 hover:bg-neutral-100 dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

  const kind = variant || title;
  if (kind === "correct" || title === "Correct Questions") {
    themeClasses =
      "bg-emerald-50 border-emerald-200 text-emerald-950 hover:bg-emerald-100/80 dark:bg-emerald-950/60 dark:border-emerald-700/60 dark:text-emerald-200 dark:hover:bg-emerald-900/70";
  } else if (kind === "incorrect" || title === "Incorrect Questions") {
    themeClasses =
      "bg-rose-50 border-rose-200 text-rose-950 hover:bg-rose-100/80 dark:bg-rose-950/60 dark:border-rose-700/60 dark:text-rose-200 dark:hover:bg-rose-900/70";
  } else if (kind === "unattempted" || title === "Unattempted Questions") {
    themeClasses =
      "bg-amber-50 border-amber-200 text-amber-950 hover:bg-amber-100/80 dark:bg-amber-950/60 dark:border-amber-700/60 dark:text-amber-200 dark:hover:bg-amber-900/70";
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.99 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25 }}
      className={`w-full border rounded-xl mb-4 transition-colors ${themeClasses}`}
    >
      <div
        className="flex justify-between items-center cursor-pointer px-4 py-3.5 select-none"
        onClick={toggleExpand}
      >
        <div className="flex items-center gap-2.5">
          <h3 className="font-semibold text-base sm:text-lg">{title}</h3>
          {typeof count === "number" && (
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-black/10 dark:bg-white/15 tabular-nums">
              {count}
            </span>
          )}
        </div>
        <motion.div
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.25 }}
          className="opacity-80"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            height="24px"
            viewBox="0 -960 960 960"
            width="24px"
            fill="currentColor"
          >
            <path d="M480-344 240-584l56-56 184 184 184-184 56 56-240 240Z" />
          </svg>
        </motion.div>
      </div>
      {isExpanded && (
        <div className="px-4 pb-4 pt-1 border-t border-black/5 dark:border-white/10">
          {children}
        </div>
      )}
    </motion.div>
  );
};

function parseAnswerSet(val) {
  if (Array.isArray(val)) return val.map((v) => String(v).trim().toLowerCase()).filter(Boolean);
  return String(val ?? "")
    .split(/[,\s;]+/)
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
}

function QuestionReviewCard({ item, status, renderLatex, indexLabel }) {
  const q = item.question || {};
  const correctSet = parseAnswerSet(item.correctAnswer);
  const givenSet = status === "unattempted" ? [] : parseAnswerSet(item.yourAnswer);
  const solutionText =
    item.solution || q.solution || DEMO_SOLUTIONS_BY_ID[q.questionId] || "";

  const statusBadge =
    status === "correct"
      ? "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/60 dark:text-emerald-200 dark:border-emerald-700"
      : status === "incorrect"
      ? "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-900/60 dark:text-rose-200 dark:border-rose-700"
      : "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-900/60 dark:text-amber-200 dark:border-amber-700";

  const statusText =
    status === "correct" ? "Correct" : status === "incorrect" ? "Incorrect" : "Unattempted";

  return (
    <div className="p-5 sm:p-6 bg-white dark:bg-[#111114] text-slate-900 dark:text-neutral-100 shadow-sm rounded-xl mb-4 border border-slate-200 dark:border-neutral-800 font-normal">
      {/* Header metadata */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200 dark:border-neutral-800">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          {indexLabel && (
            <span className="font-bold text-[#0f4c81] dark:text-sky-400">{indexLabel}</span>
          )}
          <span className="font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-200">
            {q.questionId}
          </span>
          {q.section && (
            <span className="uppercase text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300">
              {q.section}
            </span>
          )}
          {q.type && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300">
              {q.type.replace("_", " ")}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statusBadge}`}>
            {statusText}
          </span>
          <span className="text-xs sm:text-sm font-bold tabular-nums px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-neutral-800 text-slate-800 dark:text-neutral-100">
            {item.marks > 0 ? `+${item.marks}` : item.marks} marks
          </span>
        </div>
      </div>

      {/* Question Text */}
      <div className="mb-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-1.5">
          Question
        </p>
        <div
          className="bg-slate-50 dark:bg-[#18181c] text-slate-800 dark:text-neutral-100 p-4 rounded-lg border border-slate-200/80 dark:border-neutral-800 text-sm sm:text-base leading-relaxed"
          dangerouslySetInnerHTML={renderLatex(q.questionText)}
        />
        {q.diagramLink && (
          <div className="mt-3">
            <img
              src={q.diagramLink}
              alt="Question Diagram"
              className="max-w-full rounded-lg border border-slate-300 dark:border-neutral-700"
            />
          </div>
        )}
      </div>

      {/* Options */}
      {Array.isArray(q.options) && q.options.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400 mb-2">
            Options
          </p>
          <div className="space-y-2">
            {q.options.map((option) => {
              const optId = String(option.optionId || "").toLowerCase();
              const isCorrectOpt = correctSet.includes(optId);
              const isChosenOpt = givenSet.includes(optId);

              let optClass =
                "bg-slate-50 border-slate-200 text-slate-800 dark:bg-[#17171b] dark:border-neutral-800 dark:text-neutral-200";
              if (isCorrectOpt) {
                optClass =
                  "bg-emerald-50 border-emerald-400 text-emerald-950 dark:bg-emerald-950/50 dark:border-emerald-500/70 dark:text-emerald-100";
              } else if (isChosenOpt && !isCorrectOpt) {
                optClass =
                  "bg-rose-50 border-rose-400 text-rose-950 dark:bg-rose-950/50 dark:border-rose-500/70 dark:text-rose-100";
              }

              return (
                <div
                  key={option.optionId}
                  className={`flex items-start justify-between gap-3 p-3 rounded-lg border text-sm ${optClass}`}
                >
                  <div className="flex-1">
                    <p className="font-medium leading-relaxed">
                      <span className="font-bold uppercase mr-1.5">{option.optionId})</span>
                      <span dangerouslySetInnerHTML={renderLatex(option.optionText)} />
                    </p>
                    {(option.optionImage || option.optionDiagram) && (
                      <img
                        src={option.optionImage || option.optionDiagram}
                        alt={`Option ${option.optionId}`}
                        className="mt-2 max-w-xs rounded border border-slate-300 dark:border-neutral-700"
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5 flex-shrink-0">
                    {isCorrectOpt && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-600 text-white">
                        Correct
                      </span>
                    )}
                    {isChosenOpt && (
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                          isCorrectOpt ? "bg-sky-600 text-white" : "bg-rose-600 text-white"
                        }`}
                      >
                        Your Choice
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Answer Comparison Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-[#18181c] border border-slate-200 dark:border-neutral-800 text-sm">
        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
            Correct Answer
          </span>
          <span className="font-bold text-emerald-700 dark:text-emerald-400">
            {Array.isArray(item.correctAnswer)
              ? item.correctAnswer.join(", ")
              : String(item.correctAnswer ?? "—")}
          </span>
        </div>
        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
            Your Answer
          </span>
          <span className="font-bold text-slate-800 dark:text-neutral-100">
            {Array.isArray(item.yourAnswer)
              ? item.yourAnswer.join(", ")
              : String(item.yourAnswer ?? "Not Attempted")}
          </span>
        </div>
        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
            Marks Obtained
          </span>
          <span className="font-bold text-[#0f4c81] dark:text-sky-400 tabular-nums">
            {item.marks}
          </span>
        </div>
      </div>

      {/* Step-by-Step Solution Box */}
      <div className="mt-4 p-4 rounded-lg bg-sky-50/80 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-800/60">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0f4c81] dark:text-sky-400 mb-1.5">
          Step-by-Step Solution
        </p>
        {solutionText ? (
          <div
            className="text-sm text-slate-800 dark:text-neutral-200 leading-relaxed"
            dangerouslySetInnerHTML={renderLatex(solutionText)}
          />
        ) : (
          <p className="text-sm text-slate-600 dark:text-neutral-400">
            Official Answer Key: <strong className="text-slate-900 dark:text-white">{Array.isArray(item.correctAnswer) ? item.correctAnswer.join(", ") : item.correctAnswer}</strong>. Detailed written explanation has not been uploaded for this question yet.
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Builds Chart.js doughnut config that always renders visibly — even when both
 * positive and negative scores are 0 (shows a clean neutral "No Marks Scored" ring).
 */
function buildScoreChart(scoreObj, isDark) {
  const pos = Number(scoreObj?.positive || 0);
  const neg = Math.abs(Number(scoreObj?.negative || 0));
  const hasMarks = pos > 0 || neg > 0;
  const totalMagnitude = pos + neg;

  const textColor = isDark ? "#e5e5e5" : "#1e293b";
  const borderColor = isDark ? "#0c0c0e" : "#ffffff";
  const emptyColor = isDark ? "#3f3f46" : "#cbd5e1";

  const data = hasMarks
    ? {
        labels: ["Positive Score", "Negative Score"],
        datasets: [
          {
            data: [pos, neg],
            backgroundColor: ["#22c55e", "#ef4444"],
            hoverBackgroundColor: ["#16a34a", "#dc2626"],
            borderColor: [borderColor, borderColor],
            borderWidth: 2,
            hoverOffset: 12,
          },
        ],
      }
    : {
        labels: ["Positive Score", "Negative Score", "No Marks Scored"],
        datasets: [
          {
            data: [0, 0, 1],
            backgroundColor: ["#22c55e", "#ef4444", emptyColor],
            hoverBackgroundColor: ["#16a34a", "#dc2626", emptyColor],
            borderColor: [borderColor, borderColor, borderColor],
            borderWidth: 2,
            hoverOffset: 4,
          },
        ],
      };

  const options = {
    responsive: true,
    maintainAspectRatio: true,
    cutout: "65%",
    plugins: {
      tooltip: {
        callbacks: {
          label: function (tooltipItem) {
            if (!hasMarks && tooltipItem.dataIndex === 2) {
              return "No positive or negative marks in this section";
            }
            const value = tooltipItem.raw;
            const percentage =
              totalMagnitude > 0 ? ((value / totalMagnitude) * 100).toFixed(1) : "0.0";
            return `${tooltipItem.label}: ${value} (${percentage}%)`;
          },
        },
        backgroundColor: "#18181b",
        titleColor: "#ffffff",
        bodyColor: "#ffffff",
        borderWidth: 1,
        borderColor: "#3f3f46",
      },
      legend: {
        position: "bottom",
        labels: {
          color: textColor,
          padding: 14,
          font: {
            size: 13,
            weight: "600",
          },
        },
      },
      title: {
        display: true,
        text: "Score Distribution",
        color: textColor,
        font: {
          size: 16,
          weight: "bold",
        },
        padding: {
          bottom: 14,
        },
      },
    },
  };

  return { data, options, hasMarks };
}

export default function ResultsAnalysis({ params }) {
  const router = useRouter();
  const isMobile = useScreenSize();
  const pageParams = React.use(params);
  const AttemptId = pageParams.id;

  const searchParams = useSearchParams();
  const [user, authLoading] = useAuthState();
  const [testAttempt, setTestAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userObjectId, setUserObjectId] = useState(null);
  const [solutionFilter, setSolutionFilter] = useState("all");
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const syncTheme = () => setIsDark(document.documentElement.classList.contains("dark"));
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const renderLatex = (text) => renderMathHtml(text);

  const getUser = async (id) => {
    try {
      const res = await fetch("/api/getUser", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: id }),
      });
      const resjson = await res.json();
      if (res.status === 200 && resjson.user) {
        setUserObjectId(resjson.user._id);
      } else if (resjson.msg === "No user found") {
        router.push("/sign-up?oauth=google");
      } else {
        toast.error("Failed to get user details.");
      }
    } catch (err) {
      console.error("Error fetching user details:", err);
    }
  };

  useEffect(() => {
    if (user) {
      getUser(user.uid);
    } else if (!authLoading) {
      router.push("/sign-in");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    const fetchUniqueAttempt = async () => {
      try {
        const testPack = searchParams.get("pack");
        const testNumber = searchParams.get("test");
        const domain = searchParams.get("domain");

        if (!userObjectId || !testPack || !testNumber || !domain) {
          throw new Error("Missing required parameters");
        }

        const response = await fetch("/api/fetchUniqueAttempt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ AttemptId, testPack, testNumber, domain }),
        });

        if (!response.ok) {
          throw new Error("Failed to fetch unique attempt");
        }

        const data = await response.json();
        setTestAttempt(data);
      } catch (err) {
        console.error("Error fetching unique test attempt:", err);
        setError("An error occurred while fetching details from server.");
      } finally {
        setLoading(false);
      }
    };

    if (userObjectId) {
      fetchUniqueAttempt();
    }
  }, [userObjectId, searchParams]);

  // Flat list of all evaluated questions with status for the Complete Answer Key & Solutions panel
  const allReviewItems = useMemo(() => {
    if (!testAttempt?.report) return [];
    const list = [];
    const pushGroup = (arr, status) => {
      for (const item of arr || []) {
        list.push({ ...item, _status: status });
      }
    };
    pushGroup(testAttempt.report.aptitude?.correctedQuestions, "correct");
    pushGroup(testAttempt.report.aptitude?.incorrectQuestions, "incorrect");
    pushGroup(testAttempt.report.aptitude?.unattemptedQuestions, "unattempted");
    pushGroup(testAttempt.report.subject?.correctedQuestions, "correct");
    pushGroup(testAttempt.report.subject?.incorrectQuestions, "incorrect");
    pushGroup(testAttempt.report.subject?.unattemptedQuestions, "unattempted");

    // Sort cleanly by section (aptitude first) then questionId
    return list.sort((a, b) => {
      const secA = a.question?.section === "aptitude" ? 0 : 1;
      const secB = b.question?.section === "aptitude" ? 0 : 1;
      if (secA !== secB) return secA - secB;
      return String(a.question?.questionId || "").localeCompare(
        String(b.question?.questionId || "")
      );
    });
  }, [testAttempt]);

  const filteredSolutions = useMemo(() => {
    if (solutionFilter === "all") return allReviewItems;
    return allReviewItems.filter((item) => item._status === solutionFilter);
  }, [allReviewItems, solutionFilter]);

  if (isMobile) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100 dark:bg-black">
        <div className="text-center px-6">
          <h1 className="text-2xl font-bold text-red-500">Access Restricted</h1>
          <p className="text-lg mt-4 text-slate-700 dark:text-neutral-200">
            Please use a tablet or PC to view your test report.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-gray-100 dark:bg-black min-h-screen">
        <Navbar />
        <div className="min-h-[calc(100vh-150px)] container flex flex-col items-center mt-32 max-w-7xl mx-auto px-2">
          <div className="bg-white dark:bg-[#0c0c0e] font-bold rounded-2xl shadow-lg border border-gray-300 dark:border-neutral-800 p-6 md:py-10 md:px-20">
            <Loader />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gray-100 dark:bg-black min-h-screen">
        <Navbar />
        <div className="min-h-[calc(100vh-150px)] container flex flex-col items-center mt-32 max-w-4xl mx-auto px-4 md:px-8">
          <div className="bg-white dark:bg-[#0c0c0e] font-bold rounded-2xl shadow-lg border border-gray-300 dark:border-neutral-800 p-6 md:py-10 md:px-20 text-center">
            <div>{error}</div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!testAttempt) return null;

  const overallChart = testAttempt.report
    ? buildScoreChart(testAttempt.report.score, isDark)
    : null;
  const aptitudeChart = testAttempt.report
    ? buildScoreChart(testAttempt.report.aptitude?.score, isDark)
    : null;
  const subjectChart = testAttempt.report
    ? buildScoreChart(testAttempt.report.subject?.score, isDark)
    : null;

  return (
    <div className="topSection min-h-screen bg-gray-100 dark:bg-black">
      <Navbar />
      <div className="min-h-[calc(100vh-150px)] lg:max-w-7xl flex flex-col items-center mt-6 mb-8 mx-auto px-4 md:px-6">
        <div className="w-full min-h-screen pt-8 pb-10 px-4 md:px-10 bg-white dark:bg-[#0c0c0e] rounded-xl shadow-sm border border-gray-300 dark:border-neutral-800 mx-auto">
          {/* Top Attempt Header */}
          <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 pb-6 border-b border-slate-200 dark:border-neutral-800">
            <div className="flex items-start gap-3.5">
              <img
                src="/images/assignTestIcons.svg"
                alt="Assign Test Icon"
                className="w-12 object-contain hidden md:block"
              />
              <div className="space-y-1.5">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  GATE Mock for {testAttempt.domainId}
                </h1>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-[#0f4c81] dark:text-sky-400 font-semibold bg-slate-100 dark:bg-neutral-800 rounded-full px-3 py-0.5 border border-slate-300 dark:border-neutral-700">
                    {testAttempt.packId}
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-neutral-200">
                    {testAttempt.testId}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Status: {testAttempt.status?.charAt(0).toUpperCase() + testAttempt.status?.slice(1)}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400 tabular-nums">
                  Started: {new Date(testAttempt.startTime).toLocaleString()} · Ends:{" "}
                  {new Date(testAttempt.endTime).toLocaleString()}
                </p>
              </div>
            </div>

            {testAttempt.status === "evaluated" && (
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href="#solutions-section"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#0f4c81] hover:bg-[#0a3963] dark:bg-[#1565c0] dark:hover:bg-[#1976d2] transition shadow-sm"
                >
                  <span>View Answer Key &amp; Solutions</span>
                  <span aria-hidden="true">↓</span>
                </a>
                <Link
                  href="/dashboard/results"
                  className="inline-flex items-center px-3.5 py-2.5 rounded-lg text-sm font-semibold border border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition"
                >
                  ← All Results
                </Link>
              </div>
            )}
          </div>

          {testAttempt.status !== "evaluated" && (
            <div className="w-full flex-col space-y-6 justify-center items-center mt-12 md:mt-20">
              <div className="w-full flex items-center justify-center">
                <div className={style.typewriter}>
                  <div className={style.slide}>
                    <i></i>
                  </div>
                  <div className={style.paper}></div>
                  <div className={style.keyboard}></div>
                </div>
              </div>
              <div className="text-sm md:text-md text-center">
                Evaluation is done... Please refresh the page now to check your report.
              </div>
            </div>
          )}

          {testAttempt.status === "evaluated" && testAttempt.report && (
            <div className="w-full flex flex-col space-y-10 mt-8">
              {/* OVERALL SECTION */}
              <section>
                <motion.div
                  className="w-full grid grid-cols-1 lg:grid-cols-8 gap-6 items-center"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-5 text-center">
                    <h2 className="text-2xl sm:text-3xl col-span-full font-bold text-[#0f4c81] dark:text-sky-400">
                      Overall Performance
                    </h2>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {testAttempt.report.score.positive}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Total Positive Score
                      </p>
                    </div>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {testAttempt.report.score.negative}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Total Negative Score
                      </p>
                    </div>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-blue-600 dark:text-sky-400 tabular-nums">
                        {testAttempt.report.accuracy}%
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Accuracy
                      </p>
                    </div>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-blue-600 dark:text-sky-400 tabular-nums">
                        {testAttempt.report.score.total}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Total Score
                      </p>
                    </div>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm sm:col-span-2 flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-[#0f4c81] dark:text-sky-400">
                        {testAttempt.report.gateRank}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Expected GATE Rank Band
                      </p>
                    </div>
                  </div>

                  <div className="lg:col-span-3 flex flex-col items-center justify-center px-4">
                    <div className="w-full max-w-[290px]">
                      <Pie data={overallChart.data} options={overallChart.options} />
                    </div>
                    {!overallChart.hasMarks && (
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-2 text-center">
                        No marks scored yet (0 Positive · 0 Negative)
                      </p>
                    )}
                  </div>
                </motion.div>
              </section>

              <hr className="border-slate-200 dark:border-neutral-800" />

              {/* APTITUDE SECTION */}
              <section className="space-y-6">
                <div className="w-full grid grid-cols-1 lg:grid-cols-8 gap-6 items-center">
                  <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-5 text-center">
                    <h2 className="text-2xl sm:text-3xl col-span-full font-bold text-[#0f4c81] dark:text-sky-400">
                      General Aptitude
                    </h2>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {testAttempt.report.aptitude.score.positive}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Total Positive Score
                      </p>
                    </div>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {testAttempt.report.aptitude.score.negative}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Total Negative Score
                      </p>
                    </div>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-blue-600 dark:text-sky-400 tabular-nums">
                        {testAttempt.report.aptitude.accuracy}%
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Accuracy
                      </p>
                    </div>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-blue-600 dark:text-sky-400 tabular-nums">
                        {testAttempt.report.aptitude.score.total}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Total Score
                      </p>
                    </div>
                  </div>

                  <div className="lg:col-span-3 flex flex-col items-center justify-center px-4">
                    <div className="w-full max-w-[290px]">
                      <Pie data={aptitudeChart.data} options={aptitudeChart.options} />
                    </div>
                    {!aptitudeChart.hasMarks && (
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-2 text-center">
                        No marks scored in Aptitude (0 Positive · 0 Negative)
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <ExpandableSection
                    title="Correct Questions"
                    variant="correct"
                    count={testAttempt.report.aptitude.correctedQuestions.length}
                  >
                    {testAttempt.report.aptitude.correctedQuestions.length === 0 ? (
                      <p className="text-sm opacity-75 py-2">No correct questions in this section.</p>
                    ) : (
                      testAttempt.report.aptitude.correctedQuestions.map((item, idx) => (
                        <QuestionReviewCard
                          key={item.question?.questionId || idx}
                          item={item}
                          status="correct"
                          renderLatex={renderLatex}
                        />
                      ))
                    )}
                  </ExpandableSection>

                  <ExpandableSection
                    title="Incorrect Questions"
                    variant="incorrect"
                    count={testAttempt.report.aptitude.incorrectQuestions.length}
                  >
                    {testAttempt.report.aptitude.incorrectQuestions.length === 0 ? (
                      <p className="text-sm opacity-75 py-2">No incorrect questions in this section.</p>
                    ) : (
                      testAttempt.report.aptitude.incorrectQuestions.map((item, idx) => (
                        <QuestionReviewCard
                          key={item.question?.questionId || idx}
                          item={item}
                          status="incorrect"
                          renderLatex={renderLatex}
                        />
                      ))
                    )}
                  </ExpandableSection>

                  <ExpandableSection
                    title="Unattempted Questions"
                    variant="unattempted"
                    count={testAttempt.report.aptitude.unattemptedQuestions.length}
                  >
                    {testAttempt.report.aptitude.unattemptedQuestions.length === 0 ? (
                      <p className="text-sm opacity-75 py-2">No unattempted questions in this section.</p>
                    ) : (
                      testAttempt.report.aptitude.unattemptedQuestions.map((item, idx) => (
                        <QuestionReviewCard
                          key={item.question?.questionId || idx}
                          item={item}
                          status="unattempted"
                          renderLatex={renderLatex}
                        />
                      ))
                    )}
                  </ExpandableSection>
                </div>
              </section>

              <hr className="border-slate-200 dark:border-neutral-800" />

              {/* SUBJECT SECTION */}
              <section className="space-y-6">
                <div className="w-full grid grid-cols-1 lg:grid-cols-8 gap-6 items-center">
                  <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-5 text-center">
                    <h2 className="text-2xl sm:text-3xl col-span-full font-bold text-[#0f4c81] dark:text-sky-400">
                      Core Subject ({testAttempt.domainId})
                    </h2>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {testAttempt.report.subject.score.positive}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Total Positive Score
                      </p>
                    </div>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {testAttempt.report.subject.score.negative}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Total Negative Score
                      </p>
                    </div>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-blue-600 dark:text-sky-400 tabular-nums">
                        {testAttempt.report.subject.accuracy}%
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Accuracy
                      </p>
                    </div>
                    <div className="bg-gray-50 dark:bg-[#141417] border border-slate-200 dark:border-neutral-800 p-5 rounded-xl shadow-sm flex flex-col items-center">
                      <p className="text-3xl sm:text-4xl font-bold text-blue-600 dark:text-sky-400 tabular-nums">
                        {testAttempt.report.subject.score.total}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-neutral-300 mt-1.5">
                        Total Score
                      </p>
                    </div>
                  </div>

                  {/* Subject Pie Chart — always renders visibly even on 0/0 */}
                  <div className="lg:col-span-3 flex flex-col items-center justify-center px-4">
                    <div className="w-full max-w-[290px]">
                      <Pie data={subjectChart.data} options={subjectChart.options} />
                    </div>
                    {!subjectChart.hasMarks && (
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-2 text-center">
                        No marks scored in Subject (0 Positive · 0 Negative)
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <ExpandableSection
                    title="Correct Questions"
                    variant="correct"
                    count={testAttempt.report.subject.correctedQuestions.length}
                  >
                    {testAttempt.report.subject.correctedQuestions.length === 0 ? (
                      <p className="text-sm opacity-75 py-2">No correct questions in this section.</p>
                    ) : (
                      testAttempt.report.subject.correctedQuestions.map((item, idx) => (
                        <QuestionReviewCard
                          key={item.question?.questionId || idx}
                          item={item}
                          status="correct"
                          renderLatex={renderLatex}
                        />
                      ))
                    )}
                  </ExpandableSection>

                  <ExpandableSection
                    title="Incorrect Questions"
                    variant="incorrect"
                    count={testAttempt.report.subject.incorrectQuestions.length}
                  >
                    {testAttempt.report.subject.incorrectQuestions.length === 0 ? (
                      <p className="text-sm opacity-75 py-2">No incorrect questions in this section.</p>
                    ) : (
                      testAttempt.report.subject.incorrectQuestions.map((item, idx) => (
                        <QuestionReviewCard
                          key={item.question?.questionId || idx}
                          item={item}
                          status="incorrect"
                          renderLatex={renderLatex}
                        />
                      ))
                    )}
                  </ExpandableSection>

                  <ExpandableSection
                    title="Unattempted Questions"
                    variant="unattempted"
                    count={testAttempt.report.subject.unattemptedQuestions.length}
                  >
                    {testAttempt.report.subject.unattemptedQuestions.length === 0 ? (
                      <p className="text-sm opacity-75 py-2">No unattempted questions in this section.</p>
                    ) : (
                      testAttempt.report.subject.unattemptedQuestions.map((item, idx) => (
                        <QuestionReviewCard
                          key={item.question?.questionId || idx}
                          item={item}
                          status="unattempted"
                          renderLatex={renderLatex}
                        />
                      ))
                    )}
                  </ExpandableSection>
                </div>
              </section>

              <hr className="border-slate-200 dark:border-neutral-800" />

              {/* COMPLETE ANSWER KEY & STEP-BY-STEP SOLUTIONS */}
              <section id="solutions-section" className="scroll-mt-24 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-[#0f4c81] dark:text-sky-400">
                      Answer Key &amp; Step-by-Step Solutions
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-neutral-400 mt-1">
                      Review every question with official GATE answer keys, your selections, and worked explanations.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: "all", label: `All (${allReviewItems.length})` },
                      {
                        id: "correct",
                        label: `Correct (${allReviewItems.filter((i) => i._status === "correct").length})`,
                      },
                      {
                        id: "incorrect",
                        label: `Incorrect (${allReviewItems.filter((i) => i._status === "incorrect").length})`,
                      },
                      {
                        id: "unattempted",
                        label: `Unattempted (${allReviewItems.filter((i) => i._status === "unattempted").length})`,
                      },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSolutionFilter(tab.id)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border transition ${
                          solutionFilter === tab.id
                            ? "bg-[#0f4c81] dark:bg-[#1565c0] text-white border-[#0f4c81] dark:border-[#1565c0]"
                            : "bg-slate-50 dark:bg-neutral-900 text-slate-700 dark:text-neutral-200 border-slate-200 dark:border-neutral-700 hover:bg-slate-100 dark:hover:bg-neutral-800"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredSolutions.length === 0 ? (
                  <div className="p-8 text-center rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-[#141417] text-slate-600 dark:text-neutral-400 text-sm">
                    No questions match this filter.
                  </div>
                ) : (
                  <div>
                    {filteredSolutions.map((item, idx) => (
                      <QuestionReviewCard
                        key={`${item.question?.questionId || idx}-${idx}`}
                        item={item}
                        status={item._status}
                        renderLatex={renderLatex}
                        indexLabel={`Q${idx + 1}`}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
