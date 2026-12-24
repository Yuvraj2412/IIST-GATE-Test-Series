"use client";
import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Loader from "@/components/Loader";
import { useAuthState } from "@/libs/supabase/authClient";
import { TIQR_SHORT_URL } from "@/data/tiqr";
import { downloadExcelWorkbook } from "@/utils/exportExcel";

const WEBHOOK_EVENTS = [
  { id: "user.registered", label: "Candidate Registered" },
  { id: "test.enrolled", label: "Test Pack Enrolled" },
  { id: "payment.captured", label: "Payment Captured" },
  { id: "test.completed", label: "Mock Test Completed" },
  { id: "lecture.watched", label: "Lecture Watched" },
  { id: "merch.order_sync", label: "Merch Eligibility Sync" },
];

const TARGET_BADGE = {
  dhanak_website: {
    label: "DHANAK Website",
    cls: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300",
  },
  dhanak_merch: {
    label: "DHANAK Merch",
    cls: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  },
  custom: {
    label: "Custom",
    cls: "bg-slate-100 text-slate-700 dark:bg-slate-700/60 dark:text-slate-200",
  },
};

const MIGRATION_HINT_SQL = `-- Run supabase/admin_migration.sql in Supabase Dashboard → SQL Editor
-- Creates: public.lecture_views, public.webhook_endpoints, public.webhook_deliveries, public.support_queries`;

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function formatDuration(seconds) {
  const s = Math.max(0, Number(seconds || 0));
  if (!s) return "0m";
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

export default function AdminPage() {
  const [authUser, authLoading] = useAuthState();
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState("");
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState("participants");

  // Participant filters
  const [searchTerm, setSearchTerm] = useState("");
  const [branchFilter, setBranchFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Lecture filter & form
  const [lectureSearch, setLectureSearch] = useState("");
  const [lectureBranchFilter, setLectureBranchFilter] = useState("ALL");
  const [showLectureForm, setShowLectureForm] = useState(false);
  const [lectureForm, setLectureForm] = useState({
    userId: "",
    lectureTitle: "",
    moduleName: "",
    branch: "ECE",
    progressPercent: 100,
    watchedMinutes: 45,
    durationMinutes: 45,
  });
  const [savingLecture, setSavingLecture] = useState(false);

  // Webhook form
  const [showWebhookForm, setShowWebhookForm] = useState(false);
  const [webhookForm, setWebhookForm] = useState({
    name: "",
    target: "dhanak_website",
    url: "",
    secret: "",
    events: ["user.registered", "test.enrolled", "payment.captured"],
  });
  const [savingWebhook, setSavingWebhook] = useState(false);
  const [testingId, setTestingId] = useState(null);

  // Bulk Question Importer state
  const [questionBank, setQuestionBank] = useState({ totalQuestions: 0, papers: [] });
  const [importFormat, setImportFormat] = useState("csv");
  const [importText, setImportText] = useState("");
  const [importFileName, setImportFileName] = useState("");
  const [importUpsert, setImportUpsert] = useState(true);
  const [importingQuestions, setImportingQuestions] = useState(false);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [importFeedback, setImportFeedback] = useState(null);

  // TiQr Events Ticket Approval, Manual Grant & CSV Sync state
  const [actingClaimId, setActingClaimId] = useState(null);
  const [grantForm, setGrantForm] = useState({
    email: "",
    branch: "ECE",
    pack: "Pack 1 + Pack 2 (Both)",
    tiqrReference: "",
  });
  const [grantingAccess, setGrantingAccess] = useState(false);
  const [tiqrCsvText, setTiqrCsvText] = useState("");
  const [tiqrCsvFileName, setTiqrCsvFileName] = useState("");
  const [syncingTiqrCsv, setSyncingTiqrCsv] = useState(false);
  const [tiqrCsvFeedback, setTiqrCsvFeedback] = useState(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setAccessError("");
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const json = await res.json();
      if (res.status === 401 || res.status === 403) {
        setAccessError(
          res.status === 401
            ? "Please sign in with an administrator account to access the IGTS Admin Console."
            : "Your account does not have administrator privileges (requires admin or testAdmin role)."
        );
        setData(null);
        return;
      }
      if (!res.ok) {
        throw new Error(json.error || "Failed to load admin overview.");
      }
      setData(json);
      try {
        const qbRes = await fetch("/api/admin/questions/bulk", { cache: "no-store" });
        if (qbRes.ok) {
          const qbJson = await qbRes.json();
          setQuestionBank(qbJson);
        }
      } catch {
        // non-fatal
      }
    } catch (err) {
      toast.error(err.message || "Failed to load admin console.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!authUser) {
        setAccessError("Please sign in with an administrator account to access the IGTS Admin Console.");
        setLoading(false);
      } else {
        loadOverview();
      }
    }
  }, [authUser, authLoading, loadOverview]);

  const filteredParticipants = useMemo(() => {
    const list = data?.participants || [];
    const q = searchTerm.trim().toLowerCase();
    return list.filter((p) => {
      if (branchFilter !== "ALL" && p.branch !== branchFilter) return false;
      if (statusFilter === "ENROLLED" && !p.enrolled) return false;
      if (statusFilter === "NOT_ENROLLED" && p.enrolled) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.college.toLowerCase().includes(q) ||
        p.mobile.includes(q) ||
        p.registrations.some((r) => r.test.toLowerCase().includes(q) || r.pid.toLowerCase().includes(q))
      );
    });
  }, [data, searchTerm, branchFilter, statusFilter]);

  const filteredLectures = useMemo(() => {
    const list = data?.lectureViews || [];
    const q = lectureSearch.trim().toLowerCase();
    return list.filter((lv) => {
      if (lectureBranchFilter !== "ALL" && lv.branch !== lectureBranchFilter) return false;
      if (!q) return true;
      return (
        lv.lectureTitle.toLowerCase().includes(q) ||
        (lv.moduleName || "").toLowerCase().includes(q) ||
        (lv.participantName || "").toLowerCase().includes(q) ||
        (lv.participantEmail || "").toLowerCase().includes(q)
      );
    });
  }, [data, lectureSearch, lectureBranchFilter]);

  const exportParticipantsCsv = () => {
    const headers = [
      "Name",
      "Email",
      "Mobile",
      "Branch",
      "College",
      "Enrolled",
      "Registered Packs",
      "Total Paid (INR)",
      "Attempts",
      "Lectures Watched",
      "Joined At",
    ];
    const rows = filteredParticipants.map((p) => [
      p.name,
      p.email,
      p.mobile,
      p.branch,
      p.college,
      p.enrolled ? "Yes" : "No",
      p.registrations.map((r) => r.test).join(" ; "),
      p.totalPaid,
      p.attemptsCount,
      p.lecturesWatchedCount,
      p.createdAt || "",
    ]);
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `igts-2027-participants-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Participants CSV downloaded.");
  };

  const buildParticipantRow = (p, idx) => [
    idx + 1,
    p.name,
    p.email,
    p.mobile ? `+91 ${p.mobile}` : "",
    p.branch,
    p.college,
    p.registrations.map((r) => r.test).join(" ; ") || "Not Enrolled",
    p.completedAttemptsCount,
    p.totalUnlockedTests || 0,
    p.totalUnlockedTests > 0
      ? `${p.completedAttemptsCount} / ${p.totalUnlockedTests}`
      : `${p.completedAttemptsCount}`,
    p.inProgressAttemptsCount || 0,
    p.completedTestsBreakdown || "None completed yet",
    p.lecturesWatchedCount,
    p.lecturesCompletedCount,
    Number(p.totalPaid || 0),
    p.registrations.map((r) => r.pid).filter(Boolean).join(" ; "),
    p.registrations.map((r) => r.oid).filter(Boolean).join(" ; "),
    p.registrations.map((r) => formatDate(r.registrationDate)).filter(Boolean).join(" ; "),
    formatDate(p.createdAt),
  ];

  const PARTICIPANT_EXCEL_HEADERS = [
    "S.No",
    "Student Name",
    "Email",
    "Mobile",
    "GATE Branch",
    "College",
    "Chosen Package(s)",
    "Tests Completed",
    "Total Tests in Package",
    "Completion Progress",
    "Tests In Progress",
    "Completed Tests & Scores",
    "Lectures Watched",
    "Lectures Completed",
    "Total Paid (INR)",
    "TiQr / Payment Ref(s)",
    "Order ID(s)",
    "Enrollment Date(s)",
    "Account Created At",
  ];

  const exportEnrolledStudentsExcel = () => {
    if (!data) return;
    const enrolledList = (data.participants || []).filter((p) => p.enrolled);
    const dateStamp = new Date().toISOString().slice(0, 10);

    const sheets = [
      {
        name: "Enrolled Students",
        headers: PARTICIPANT_EXCEL_HEADERS,
        rows: enrolledList.map((p, idx) => buildParticipantRow(p, idx)),
      },
      {
        name: "Current Filtered View",
        headers: PARTICIPANT_EXCEL_HEADERS,
        rows: filteredParticipants.map((p, idx) => buildParticipantRow(p, idx)),
      },
    ];

    downloadExcelWorkbook(`IGTS-2027-Enrolled-Students-${dateStamp}.xlsx`, sheets);
    toast.success(`Downloaded Excel (.xlsx) for ${enrolledList.length} enrolled student(s).`);
  };

  const exportFullAdminExcel = () => {
    if (!data) return;
    const dateStamp = new Date().toISOString().slice(0, 10);
    const allParticipants = data.participants || [];
    const enrolledList = allParticipants.filter((p) => p.enrolled);
    const allAttempts = data.attempts || [];
    const allPayments = data.payments || [];
    const allLectures = data.lectureViews || [];
    const allSupport = data.supportQueries || [];
    const allWebhooks = data.webhooks || [];

    const sheets = [
      {
        name: "Enrolled Students",
        headers: PARTICIPANT_EXCEL_HEADERS,
        rows: enrolledList.map((p, idx) => buildParticipantRow(p, idx)),
      },
      {
        name: "All Candidates",
        headers: [
          "S.No",
          "Enrolled",
          "Role",
          ...PARTICIPANT_EXCEL_HEADERS.slice(1),
        ],
        rows: allParticipants.map((p, idx) => [
          idx + 1,
          p.enrolled ? "Yes" : "No",
          p.role || "user",
          ...buildParticipantRow(p, idx).slice(1),
        ]),
      },
      {
        name: "Test Attempts & Scores",
        headers: [
          "S.No",
          "Student Name",
          "Email",
          "Branch",
          "Paper Stream",
          "Pack",
          "Test",
          "Status",
          "Score (/100)",
          "Accuracy (%)",
          "Predicted GATE Rank",
          "Started At",
          "End Time",
        ],
        rows: allAttempts.map((a, idx) => [
          idx + 1,
          a.candidateName,
          a.candidateEmail,
          a.candidateBranch,
          a.domainId,
          a.packId,
          a.testId,
          a.status,
          a.score !== null && a.score !== undefined ? Number(Number(a.score).toFixed(2)) : "",
          a.accuracy !== null && a.accuracy !== undefined
            ? Number(Number(a.accuracy).toFixed(2))
            : "",
          a.gateRank || "",
          formatDate(a.startTime),
          formatDate(a.endTime),
        ]),
      },
      {
        name: "Payments & TiQr",
        headers: [
          "S.No",
          "Student Name",
          "Email",
          "Mobile",
          "Chosen Package",
          "Amount (INR)",
          "Status",
          "TiQr Booking / Order ID",
          "Payment Ref",
          "Created At",
        ],
        rows: allPayments.map((pay, idx) => [
          idx + 1,
          pay.candidateName,
          pay.candidateEmail,
          pay.candidateMobile ? `+91 ${pay.candidateMobile}` : "",
          pay.test,
          Number(pay.amount || 0),
          pay.status,
          pay.orderId,
          pay.paymentId,
          formatDate(pay.createdAt),
        ]),
      },
      {
        name: "Lectures Watched",
        headers: [
          "S.No",
          "Student Name",
          "Email",
          "Branch",
          "Module",
          "Lecture Title",
          "Progress (%)",
          "Watched Duration",
          "Total Duration",
          "Completed",
          "Last Watched At",
        ],
        rows: allLectures.map((lv, idx) => [
          idx + 1,
          lv.participantName || "",
          lv.participantEmail || "",
          lv.branch || lv.participantBranch || "",
          lv.moduleName || "",
          lv.lectureTitle || "",
          Number(lv.progressPercent || 0),
          formatDuration(lv.watchedSeconds),
          formatDuration(lv.durationSeconds),
          lv.completed || Number(lv.progressPercent) >= 95 ? "Yes" : "No",
          formatDate(lv.lastWatchedAt),
        ]),
      },
      {
        name: "Support & Webhooks",
        headers: [
          "Record Type",
          "Name / Endpoint",
          "Email / Target URL",
          "Status / Routed To",
          "Details / Events",
          "Timestamp",
        ],
        rows: [
          ...allSupport.map((q) => [
            "Support Enquiry",
            q.name,
            q.email,
            q.routedTo || data.supportInbox || "",
            q.message,
            formatDate(q.createdAt),
          ]),
          ...allWebhooks.map((w) => [
            `Webhook (${w.target || "custom"})`,
            w.name,
            w.url,
            w.enabled ? "Active" : "Paused",
            Array.isArray(w.events) ? w.events.join(", ") : "",
            formatDate(w.createdAt),
          ]),
        ],
      },
    ];

    downloadExcelWorkbook(`IGTS-2027-Full-Admin-Portal-${dateStamp}.xlsx`, sheets);
    toast.success("Complete 6-sheet Admin Excel (.xlsx) workbook downloaded!");
  };

  const handleSaveLecture = async (e) => {
    e.preventDefault();
    if (!lectureForm.userId || !lectureForm.lectureTitle.trim()) {
      toast.error("Please select a participant and enter a lecture title.");
      return;
    }
    setSavingLecture(true);
    try {
      const res = await fetch("/api/admin/lectures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: lectureForm.userId,
          lectureTitle: lectureForm.lectureTitle.trim(),
          moduleName: lectureForm.moduleName.trim(),
          branch: lectureForm.branch,
          progressPercent: Number(lectureForm.progressPercent),
          watchedSeconds: Number(lectureForm.watchedMinutes || 0) * 60,
          durationSeconds: Number(lectureForm.durationMinutes || 0) * 60,
          completed: Number(lectureForm.progressPercent) >= 95,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save lecture watch entry.");
      toast.success("Lecture watch record saved.");
      setShowLectureForm(false);
      setLectureForm((prev) => ({ ...prev, lectureTitle: "", moduleName: "" }));
      await loadOverview();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingLecture(false);
    }
  };

  const handleDeleteLecture = async (id) => {
    try {
      const res = await fetch(`/api/admin/lectures?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to remove lecture record.");
      toast.success("Lecture watch record removed.");
      await loadOverview();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const applyWebhookPreset = (preset) => {
    setShowWebhookForm(true);
    if (preset === "dhanak_website") {
      setWebhookForm({
        name: "DHANAK 2027 Main Website Sync",
        target: "dhanak_website",
        url: "https://dhanakiist.org/api/webhooks/igts",
        secret: "",
        events: ["user.registered", "test.enrolled", "payment.captured", "test.completed"],
      });
    } else if (preset === "dhanak_merch") {
      setWebhookForm({
        name: "DHANAK Merch Store Sync",
        target: "dhanak_merch",
        url: "https://dhanakiist.org/api/webhooks/merch",
        secret: "",
        events: ["test.enrolled", "payment.captured", "merch.order_sync"],
      });
    }
  };

  const toggleEventInForm = (eventId) => {
    setWebhookForm((prev) => ({
      ...prev,
      events: prev.events.includes(eventId)
        ? prev.events.filter((e) => e !== eventId)
        : [...prev.events, eventId],
    }));
  };

  const handleCreateWebhook = async (e) => {
    e.preventDefault();
    if (!webhookForm.name.trim() || !webhookForm.url.trim()) {
      toast.error("Please enter webhook name and URL.");
      return;
    }
    if (webhookForm.events.length === 0) {
      toast.error("Select at least one event.");
      return;
    }
    setSavingWebhook(true);
    try {
      const res = await fetch("/api/admin/webhooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(webhookForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create webhook.");
      toast.success("Webhook endpoint saved.");
      setShowWebhookForm(false);
      setWebhookForm({
        name: "",
        target: "dhanak_website",
        url: "",
        secret: "",
        events: ["user.registered", "test.enrolled", "payment.captured"],
      });
      await loadOverview();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleToggleWebhook = async (ep) => {
    try {
      const res = await fetch("/api/admin/webhooks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ep.id, enabled: !ep.enabled }),
      });
      if (!res.ok) throw new Error("Failed to toggle webhook.");
      toast.success(ep.enabled ? "Webhook paused." : "Webhook enabled.");
      await loadOverview();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteWebhook = async (id) => {
    try {
      const res = await fetch(`/api/admin/webhooks?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete webhook.");
      toast.success("Webhook deleted.");
      await loadOverview();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleTestWebhook = async (endpointId) => {
    setTestingId(endpointId);
    try {
      const res = await fetch("/api/admin/webhooks/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpointId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Test ping failed.");
      const delivery = json.delivery;
      if (delivery?.success) {
        toast.success(`Test ping delivered (HTTP ${delivery.responseStatus}, ${delivery.durationMs}ms).`);
      } else {
        toast.error(
          `Endpoint responded with HTTP ${delivery?.responseStatus || 0}: ${
            delivery?.responseBody || "unreachable"
          }`
        );
      }
      await loadOverview();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setTestingId(null);
    }
  };

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied.`);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  };

  const downloadSampleTemplate = (fmt) => {
    if (fmt === "csv") {
      const sampleCsv = [
        "questionId,domainId,packId,testId,section,type,questionText,optionA,optionB,optionC,optionD,correctAnswers,marks,negativeMarks,difficulty,diagramLink",
        '"ECE-P1-T2-Q01","ECE","Pack 1","Test 2","aptitude","MCQ_SINGLE","If $2^x = 32$, find $x$.","3","4","5","6","c",1,0.33,"easy",""',
        '"ECE-P1-T2-Q02","ECE","Pack 1","Test 2","subject","MCQ_MULTIPLE","Select ALL linear elements:","Resistor","Capacitor","Diode","Inductor","a;b;d",2,0,"medium",""',
        '"ECE-P1-T2-Q03","ECE","Pack 1","Test 2","subject","NUMERICAL","Current through a $10\\,\\Omega$ resistor with $50\\,\\text{V}$ across it (in A):","","","","","4.9-5.1",2,0,"easy",""',
      ].join("\n");
      const blob = new Blob([sampleCsv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "igts-questions-template.csv";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Sample CSV template downloaded.");
    } else {
      const sampleJson = JSON.stringify(
        [
          {
            questionId: "ECE-P1-T2-Q01",
            domainId: "ECE",
            packId: "Pack 1",
            testId: "Test 2",
            section: "aptitude",
            type: "MCQ_SINGLE",
            questionText: "If $2^x = 32$, find $x$.",
            options: [
              { optionId: "a", optionText: "$3$", optionImage: "" },
              { optionId: "b", optionText: "$4$", optionImage: "" },
              { optionId: "c", optionText: "$5$", optionImage: "" },
              { optionId: "d", optionText: "$6$", optionImage: "" },
            ],
            correctAnswers: ["c"],
            marks: 1,
            negativeMarks: 0.33,
            difficulty: "easy",
            diagramLink: null,
          },
          {
            questionId: "ECE-P1-T2-Q02",
            domainId: "ECE",
            packId: "Pack 1",
            testId: "Test 2",
            section: "subject",
            type: "NUMERICAL",
            questionText: "Current through a $10\\,\\Omega$ resistor with $50\\,\\text{V}$ across it (in A):",
            options: [],
            correctAnswers: ["4.9-5.1"],
            marks: 2,
            negativeMarks: 0,
            difficulty: "easy",
            diagramLink: null,
          },
        ],
        null,
        2
      );
      const blob = new Blob([sampleJson], { type: "application/json;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "igts-questions-template.json";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Sample JSON template downloaded.");
    }
  };

  const handleQuestionFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);
    if (file.name.toLowerCase().endsWith(".json")) {
      setImportFormat("json");
    } else if (file.name.toLowerCase().endsWith(".csv")) {
      setImportFormat("csv");
    }
    const text = await file.text();
    setImportText(text);
    setImportFeedback(null);
  };

  const handleBulkImportSubmit = async (e) => {
    e.preventDefault();
    if (!importText.trim()) {
      toast.error("Please upload or paste CSV/JSON question data first.");
      return;
    }
    setImportingQuestions(true);
    setImportFeedback(null);
    try {
      const payload =
        importFormat === "csv"
          ? { format: "csv", csvText: importText, upsert: importUpsert }
          : { format: "json", jsonText: importText, upsert: importUpsert };

      const res = await fetch("/api/admin/questions/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setImportFeedback({ ok: false, message: json.error || "Import failed.", errors: json.errors || [] });
        toast.error(json.error || "Bulk import failed.");
        return;
      }
      setImportFeedback({
        ok: true,
        message: json.message,
        errors: json.errors || [],
      });
      toast.success(json.message);
      await loadOverview();
    } catch (err) {
      setImportFeedback({ ok: false, message: err.message || "Unexpected error.", errors: [] });
      toast.error(err.message || "Unexpected import error.");
    } finally {
      setImportingQuestions(false);
    }
  };

  const handleSeedDemoMock = async () => {
    setSeedingDemo(true);
    setImportFeedback(null);
    try {
      const res = await fetch("/api/admin/questions/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed-demo", upsert: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to seed demo questions.");
      toast.success(json.message || "Demo mock test seeded.");
      setImportFeedback({ ok: true, message: json.message, errors: [] });
      await loadOverview();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSeedingDemo(false);
    }
  };

  const handleTiqrClaimAction = async (paymentRowId, action) => {
    setActingClaimId(paymentRowId);
    try {
      const res = await fetch("/api/admin/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, paymentRowId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Failed to ${action} claim.`);
      toast.success(json.message || "Updated successfully.");
      await loadOverview();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActingClaimId(null);
    }
  };

  const handleManualGrant = async (e) => {
    e.preventDefault();
    if (!grantForm.email.trim()) {
      toast.error("Enter the candidate's registered email.");
      return;
    }
    setGrantingAccess(true);
    try {
      const res = await fetch("/api/admin/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "grant", ...grantForm }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to grant enrollment.");
      toast.success(json.message || "Pack unlocked!");
      setGrantForm((prev) => ({ ...prev, email: "", tiqrReference: "" }));
      await loadOverview();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGrantingAccess(false);
    }
  };

  const handleTiqrCsvFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTiqrCsvFileName(file.name);
    const txt = await file.text();
    setTiqrCsvText(txt);
  };

  const handleSyncTiqrCsv = async (e) => {
    e.preventDefault();
    if (!tiqrCsvText.trim()) {
      toast.error("Please select or paste a TiQr Events attendee CSV export.");
      return;
    }
    setSyncingTiqrCsv(true);
    setTiqrCsvFeedback(null);
    try {
      const res = await fetch("/api/admin/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "import-csv", csvText: tiqrCsvText }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "CSV sync failed.");
      toast.success(json.message);
      setTiqrCsvFeedback({ ok: true, message: json.message, unmatched: json.unmatched || [] });
      await loadOverview();
    } catch (err) {
      toast.error(err.message);
      setTiqrCsvFeedback({ ok: false, message: err.message, unmatched: [] });
    } finally {
      setSyncingTiqrCsv(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-black text-slate-900 dark:text-neutral-100">
      <Navbar />

      <main className="flex-1 w-full pb-20">
        {/* Top Banner */}
        <section className="cosmicHeader text-white">
          <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <div className="text-xs flex items-center gap-2 text-slate-400">
                  <Link href="/dashboard" className="hover:text-white transition">
                    Dashboard
                  </Link>
                  <span>/</span>
                  <span className="text-amber-300 font-semibold">Admin Console</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2">
                  IGTS 2027 Admin Console
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  Manage test series participants, lecture watch progress, and outgoing webhooks for
                  DHANAK Website &amp; Merch.
                </p>
              </div>
              {data && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={exportFullAdminExcel}
                    className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
                  >
                    ⬇ Download Full Admin Excel (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={loadOverview}
                    className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-white/10 hover:bg-white/20 border border-white/20 transition"
                  >
                    ↻ Refresh
                  </button>
                  <Link
                    href="/addQuestion"
                    className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#1565c0] hover:bg-[#1976d2] text-white transition"
                  >
                    + Add Question
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8">
          {loading ? (
            <div className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 p-16 flex justify-center">
              <Loader />
            </div>
          ) : accessError ? (
            <div className="max-w-lg mx-auto bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 p-8 text-center space-y-4 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Administrator Access Required
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">{accessError}</p>
              {authUser?.email && (
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  Currently signed in as <strong className="text-slate-700 dark:text-neutral-200">{authUser.email}</strong>
                </p>
              )}
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link
                  href="/sign-in?next=%2Fadmin"
                  className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#0f4c81] hover:bg-[#0a3963] transition"
                >
                  {authUser ? "Switch to Admin Account" : "Sign In as Admin"}
                </Link>
                <Link
                  href="/dashboard"
                  className="px-5 py-2.5 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-neutral-700 transition"
                >
                  Back to Dashboard
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Migration notice if new tables aren't yet created in Supabase */}
              {Array.isArray(data?.missingTables) && data.missingTables.length > 0 && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-amber-900 dark:text-amber-300">
                      One-time Supabase SQL setup needed for new Admin tables
                    </p>
                    <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-200/90">
                      Missing tables: <code className="font-mono font-semibold">{data.missingTables.join(", ")}</code>. Run{" "}
                      <code className="font-mono font-semibold">supabase/admin_migration.sql</code> once in Supabase Dashboard → SQL Editor to enable Lecture Tracking, Webhooks, and Support Logs.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(MIGRATION_HINT_SQL, "Migration note")}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white whitespace-nowrap self-start sm:self-center"
                  >
                    Copy File Reference
                  </button>
                </div>
              )}

              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                {[
                  { label: "Total Candidates", value: data.stats.totalUsers, sub: "Registered profiles" },
                  {
                    label: "Enrolled Participants",
                    value: data.stats.enrolledParticipants,
                    sub: `${data.stats.totalRegistrations} pack(s) sold`,
                  },
                  {
                    label: "Paid Revenue",
                    value: `₹${Number(data.stats.totalPaidRevenue || 0).toLocaleString("en-IN")}`,
                    sub: `${data.stats.totalAttempts} test attempts`,
                  },
                  {
                    label: "Lectures Watched",
                    value: data.stats.totalLectureViews,
                    sub: "Tracked watch logs",
                  },
                  {
                    label: "Active Webhooks",
                    value: data.stats.activeWebhooks,
                    sub: "DHANAK & Merch",
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 p-4 shadow-sm"
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {kpi.label}
                    </p>
                    <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                      {kpi.value}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              {/* Navigation Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-neutral-800 pb-3">
                {[
                  { id: "participants", label: `Participants (${data.participants.length})` },
                  {
                    id: "tiqr",
                    label: `TiQr Tickets (${data.stats.pendingTiqrClaimsCount || 0} Pending)`,
                  },
                  { id: "questions", label: `Question Bank & Bulk Import (${questionBank?.totalQuestions ?? 0})` },
                  { id: "lectures", label: `Lectures Watched (${data.lectureViews.length})` },
                  { id: "webhooks", label: `DHANAK & Merch Webhooks (${data.webhooks.length})` },
                  { id: "support", label: `Support & Tools (${data.supportQueries.length})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                      activeTab === tab.id
                        ? "bg-[#0f4c81] dark:bg-[#1565c0] text-white shadow-sm"
                        : "bg-white dark:bg-[#0c0c0e] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-neutral-800 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: PARTICIPANTS */}
              {activeTab === "participants" && (
                <div className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm overflow-hidden">
                  <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-neutral-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Search name, email, college, mobile, or payment ID..."
                        className="w-full sm:max-w-xs px-3.5 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                      />
                      <select
                        value={branchFilter}
                        onChange={(e) => setBranchFilter(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                      >
                        <option value="ALL">All Branches</option>
                        <option value="ECE">ECE</option>
                        <option value="Aerospace">Aerospace</option>
                        <option value="Mechanical">Mechanical</option>
                      </select>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                      >
                        <option value="ALL">All Candidates</option>
                        <option value="ENROLLED">Enrolled in Test Series</option>
                        <option value="NOT_ENROLLED">Signed Up (Not Enrolled)</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                      <button
                        type="button"
                        onClick={exportEnrolledStudentsExcel}
                        className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition whitespace-nowrap"
                      >
                        ⬇ Enrolled Excel (.xlsx)
                      </button>
                      <button
                        type="button"
                        onClick={exportParticipantsCsv}
                        className="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-800 transition whitespace-nowrap"
                      >
                        ↓ CSV ({filteredParticipants.length})
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead className="bg-slate-50 dark:bg-[#141416] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-neutral-800">
                        <tr>
                          <th className="py-3 px-4 font-semibold">Participant</th>
                          <th className="py-3 px-4 font-semibold">Branch &amp; College</th>
                          <th className="py-3 px-4 font-semibold">Chosen Package(s)</th>
                          <th className="py-3 px-4 font-semibold">Paid</th>
                          <th className="py-3 px-4 font-semibold">Tests Completed</th>
                          <th className="py-3 px-4 font-semibold">Lectures</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {filteredParticipants.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-10 text-center text-slate-500">
                              No matching participants found.
                            </td>
                          </tr>
                        ) : (
                          filteredParticipants.map((p) => (
                            <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                              <td className="py-3.5 px-4 align-top">
                                <p className="font-bold text-slate-900 dark:text-white">{p.name}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">{p.email}</p>
                                {p.mobile && (
                                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                    +91 {p.mobile}
                                  </p>
                                )}
                              </td>
                              <td className="py-3.5 px-4 align-top">
                                <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300">
                                  {p.branch}
                                </span>
                                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-[200px]">
                                  {p.college || "—"}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 align-top">
                                {p.registrations.length === 0 ? (
                                  <span className="text-xs text-slate-400">Not enrolled yet</span>
                                ) : (
                                  <div className="space-y-1">
                                    {p.registrations.map((r) => (
                                      <div
                                        key={r.id}
                                        className="text-xs bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 px-2 py-1 rounded border border-emerald-200 dark:border-emerald-500/30"
                                      >
                                        <p className="font-semibold">{r.test}</p>
                                        <p className="font-mono text-[10px] opacity-80">{r.pid}</p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </td>
                              <td className="py-3.5 px-4 align-top font-semibold tabular-nums whitespace-nowrap">
                                {p.totalPaid > 0 ? `₹${p.totalPaid}` : "—"}
                              </td>
                              <td className="py-3.5 px-4 align-top tabular-nums">
                                <p className="font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                  {p.completedAttemptsCount} /{" "}
                                  {p.totalUnlockedTests || p.attemptsCount || 0}{" "}
                                  <span className="text-xs font-normal text-slate-500">
                                    completed
                                  </span>
                                </p>
                                {p.inProgressAttemptsCount > 0 && (
                                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                                    {p.inProgressAttemptsCount} in progress
                                  </p>
                                )}
                                {p.completedTestsBreakdown && (
                                  <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5 max-w-[220px]">
                                    {p.completedTestsBreakdown}
                                  </p>
                                )}
                              </td>
                              <td className="py-3.5 px-4 align-top tabular-nums whitespace-nowrap">
                                <span className="font-semibold text-[#0f4c81] dark:text-sky-300">
                                  {p.lecturesWatchedCount}
                                </span>{" "}
                                <span className="text-xs text-slate-500">
                                  ({p.lecturesCompletedCount} done)
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 2: LECTURES WATCHED */}
              {activeTab === "lectures" && (
                <div className="space-y-4">
                  <div className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm p-4 sm:p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
                        <input
                          type="text"
                          value={lectureSearch}
                          onChange={(e) => setLectureSearch(e.target.value)}
                          placeholder="Search participant, lecture title, or module..."
                          className="w-full sm:max-w-xs px-3.5 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                        />
                        <select
                          value={lectureBranchFilter}
                          onChange={(e) => setLectureBranchFilter(e.target.value)}
                          className="px-3 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                        >
                          <option value="ALL">All Branches</option>
                          <option value="ECE">ECE</option>
                          <option value="Aerospace">Aerospace</option>
                          <option value="Mechanical">Mechanical</option>
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowLectureForm((v) => !v)}
                        className="px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-white bg-[#0f4c81] hover:bg-[#0a3963] transition self-start sm:self-auto"
                      >
                        {showLectureForm ? "Close Form" : "+ Log Lecture Watch"}
                      </button>
                    </div>

                    {showLectureForm && (
                      <form
                        onSubmit={handleSaveLecture}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-4 border-t border-slate-200 dark:border-neutral-800"
                      >
                        <div>
                          <label className="block text-xs font-semibold mb-1">Participant *</label>
                          <select
                            required
                            value={lectureForm.userId}
                            onChange={(e) => {
                              const picked = data.participants.find((p) => p.id === e.target.value);
                              setLectureForm((prev) => ({
                                ...prev,
                                userId: e.target.value,
                                branch:
                                  picked && ["ECE", "Aerospace", "Mechanical"].includes(picked.branch)
                                    ? picked.branch
                                    : prev.branch,
                              }));
                            }}
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                          >
                            <option value="">Select Participant</option>
                            {data.participants.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.email})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold mb-1">Lecture Title *</label>
                          <input
                            type="text"
                            required
                            value={lectureForm.lectureTitle}
                            onChange={(e) =>
                              setLectureForm((prev) => ({ ...prev, lectureTitle: e.target.value }))
                            }
                            placeholder="e.g., Propulsion — Jet Cycles Lecture 01"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold mb-1">Module / Subject</label>
                          <input
                            type="text"
                            value={lectureForm.moduleName}
                            onChange={(e) =>
                              setLectureForm((prev) => ({ ...prev, moduleName: e.target.value }))
                            }
                            placeholder="e.g., Propulsion / Signals / Thermo"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold mb-1">Branch *</label>
                          <select
                            value={lectureForm.branch}
                            onChange={(e) =>
                              setLectureForm((prev) => ({ ...prev, branch: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                          >
                            <option value="ECE">ECE</option>
                            <option value="Aerospace">Aerospace</option>
                            <option value="Mechanical">Mechanical</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold mb-1">Progress (%)</label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={lectureForm.progressPercent}
                            onChange={(e) =>
                              setLectureForm((prev) => ({
                                ...prev,
                                progressPercent: e.target.value,
                              }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs font-semibold mb-1">Watched (min)</label>
                            <input
                              type="number"
                              min={0}
                              value={lectureForm.watchedMinutes}
                              onChange={(e) =>
                                setLectureForm((prev) => ({
                                  ...prev,
                                  watchedMinutes: e.target.value,
                                }))
                              }
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold mb-1">Total (min)</label>
                            <input
                              type="number"
                              min={0}
                              value={lectureForm.durationMinutes}
                              onChange={(e) =>
                                setLectureForm((prev) => ({
                                  ...prev,
                                  durationMinutes: e.target.value,
                                }))
                              }
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                            />
                          </div>
                        </div>

                        <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                          <button
                            type="submit"
                            disabled={savingLecture}
                            className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60"
                          >
                            {savingLecture ? "Saving..." : "Save Lecture Record"}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>

                  <div className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead className="bg-slate-50 dark:bg-[#141416] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-neutral-800">
                          <tr>
                            <th className="py-3 px-4 font-semibold">Participant</th>
                            <th className="py-3 px-4 font-semibold">Lecture &amp; Module</th>
                            <th className="py-3 px-4 font-semibold">Branch</th>
                            <th className="py-3 px-4 font-semibold">Progress</th>
                            <th className="py-3 px-4 font-semibold">Last Watched</th>
                            <th className="py-3 px-4 font-semibold text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {filteredLectures.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-10 text-center text-slate-500">
                                No lecture watch records logged yet. Use &ldquo;+ Log Lecture Watch&rdquo; or POST to{" "}
                                <code className="font-mono text-xs">/api/admin/lectures</code>.
                              </td>
                            </tr>
                          ) : (
                            filteredLectures.map((lv) => (
                              <tr key={lv.id}>
                                <td className="py-3.5 px-4">
                                  <p className="font-semibold text-slate-900 dark:text-white">
                                    {lv.participantName}
                                  </p>
                                  <p className="text-xs text-slate-500">{lv.participantEmail}</p>
                                </td>
                                <td className="py-3.5 px-4">
                                  <p className="font-semibold">{lv.lectureTitle}</p>
                                  {lv.moduleName && (
                                    <p className="text-xs text-slate-500">{lv.moduleName}</p>
                                  )}
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300">
                                    {lv.branch}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 min-w-[150px]">
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full rounded-full ${
                                          lv.completed ? "bg-emerald-500" : "bg-sky-500"
                                        }`}
                                        style={{ width: `${Math.min(100, Number(lv.progressPercent || 0))}%` }}
                                      />
                                    </div>
                                    <span className="text-xs font-bold tabular-nums">
                                      {lv.progressPercent}%
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    {formatDuration(lv.watchedSeconds)} / {formatDuration(lv.durationSeconds)}
                                  </p>
                                </td>
                                <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                                  {formatDate(lv.lastWatchedAt)}
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteLecture(lv.id)}
                                    className="text-xs font-semibold text-rose-600 hover:underline"
                                  >
                                    Remove
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: WEBHOOKS (DHANAK WEBSITE & MERCH) */}
              {activeTab === "webhooks" && (
                <div className="space-y-6">
                  <div className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm p-5 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-bold">DHANAK Website &amp; Merch Webhooks</h2>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                          Every event is signed with HMAC-SHA256 in the{" "}
                          <code className="font-mono">X-IGTS-Signature</code> header.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => applyWebhookPreset("dhanak_website")}
                          className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white"
                        >
                          + DHANAK Website Webhook
                        </button>
                        <button
                          type="button"
                          onClick={() => applyWebhookPreset("dhanak_merch")}
                          className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white"
                        >
                          + DHANAK Merch Webhook
                        </button>
                      </div>
                    </div>

                    {showWebhookForm && (
                      <form
                        onSubmit={handleCreateWebhook}
                        className="pt-4 border-t border-slate-200 dark:border-neutral-800 space-y-4"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold mb-1">Webhook Name *</label>
                            <input
                              type="text"
                              required
                              value={webhookForm.name}
                              onChange={(e) =>
                                setWebhookForm((prev) => ({ ...prev, name: e.target.value }))
                              }
                              placeholder="DHANAK Website / Merch Sync"
                              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold mb-1">Integration Target *</label>
                            <select
                              value={webhookForm.target}
                              onChange={(e) =>
                                setWebhookForm((prev) => ({ ...prev, target: e.target.value }))
                              }
                              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-base sm:text-sm"
                            >
                              <option value="dhanak_website">DHANAK Main Website (dhanakiist.org)</option>
                              <option value="dhanak_merch">DHANAK Merch Store</option>
                              <option value="custom">Custom Endpoint</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold mb-1">Endpoint URL (HTTPS) *</label>
                            <input
                              type="url"
                              required
                              value={webhookForm.url}
                              onChange={(e) =>
                                setWebhookForm((prev) => ({ ...prev, url: e.target.value }))
                              }
                              placeholder="https://dhanakiist.org/api/webhooks/igts"
                              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-base sm:text-sm font-mono"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold mb-1">
                              Signing Secret (leave blank to auto-generate)
                            </label>
                            <input
                              type="text"
                              value={webhookForm.secret}
                              onChange={(e) =>
                                setWebhookForm((prev) => ({ ...prev, secret: e.target.value }))
                              }
                              placeholder="Auto-generated whsec_..."
                              className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-base sm:text-sm font-mono"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold mb-2">Subscribed Events *</label>
                          <div className="flex flex-wrap gap-2">
                            {WEBHOOK_EVENTS.map((ev) => {
                              const checked = webhookForm.events.includes(ev.id);
                              return (
                                <button
                                  key={ev.id}
                                  type="button"
                                  onClick={() => toggleEventInForm(ev.id)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                                    checked
                                      ? "bg-[#0f4c81] text-white border-[#0f4c81]"
                                      : "bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                                  }`}
                                >
                                  {checked ? "✓ " : ""}
                                  {ev.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowWebhookForm(false)}
                            className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={savingWebhook}
                            className="px-5 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60"
                          >
                            {savingWebhook ? "Saving..." : "Save Webhook"}
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Configured Webhooks */}
                    <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                      {data.webhooks.length === 0 ? (
                        <div className="p-8 text-center text-sm text-slate-500">
                          No webhooks configured yet. Click &ldquo;+ DHANAK Website Webhook&rdquo; or &ldquo;+ DHANAK Merch Webhook&rdquo; above to add one.
                        </div>
                      ) : (
                        data.webhooks.map((ep) => {
                          const badge = TARGET_BADGE[ep.target] || TARGET_BADGE.custom;
                          return (
                            <div
                              key={ep.id}
                              className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                            >
                              <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${badge.cls}`}>
                                    {badge.label}
                                  </span>
                                  <h3 className="font-bold text-sm sm:text-base">{ep.name}</h3>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                      ep.enabled
                                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                                        : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                                    }`}
                                  >
                                    {ep.enabled ? "Active" : "Paused"}
                                  </span>
                                </div>
                                <p className="text-xs font-mono text-slate-600 dark:text-slate-300 break-all">
                                  {ep.url}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {(ep.events || []).map((ev) => (
                                    <span
                                      key={ev}
                                      className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                                    >
                                      {ev}
                                    </span>
                                  ))}
                                </div>
                                <p className="text-[11px] text-slate-500">
                                  Last trigger: {formatDate(ep.lastTriggeredAt)}
                                  {ep.lastStatus !== null && ep.lastStatus !== undefined
                                    ? ` (HTTP ${ep.lastStatus})`
                                    : ""}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                                {ep.secret && (
                                  <button
                                    type="button"
                                    onClick={() => copyText(ep.secret, "Signing secret")}
                                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                                  >
                                    Copy Secret
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={testingId === ep.id}
                                  onClick={() => handleTestWebhook(ep.id)}
                                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#0f4c81] hover:bg-[#0a3963] disabled:opacity-60"
                                >
                                  {testingId === ep.id ? "Pinging..." : "Send Test Ping"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleWebhook(ep)}
                                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700"
                                >
                                  {ep.enabled ? "Pause" : "Enable"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteWebhook(ep.id)}
                                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Delivery Logs */}
                  <div className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-200 dark:border-neutral-800">
                      <h3 className="text-sm font-bold">Recent Webhook Deliveries</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-slate-50 dark:bg-[#141416] border-b border-slate-200 dark:border-neutral-800">
                          <tr>
                            <th className="py-2.5 px-4 font-semibold">Endpoint</th>
                            <th className="py-2.5 px-4 font-semibold">Event</th>
                            <th className="py-2.5 px-4 font-semibold">Status</th>
                            <th className="py-2.5 px-4 font-semibold">Latency</th>
                            <th className="py-2.5 px-4 font-semibold">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                          {data.deliveries.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-slate-500">
                                No deliveries recorded yet.
                              </td>
                            </tr>
                          ) : (
                            data.deliveries.map((d) => (
                              <tr key={d.id}>
                                <td className="py-2.5 px-4 font-semibold">{d.endpointName}</td>
                                <td className="py-2.5 px-4 font-mono">{d.event}</td>
                                <td className="py-2.5 px-4">
                                  <span
                                    className={`px-2 py-0.5 rounded font-bold ${
                                      d.success
                                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                                        : "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300"
                                    }`}
                                  >
                                    {d.success ? `OK ${d.responseStatus}` : `FAIL ${d.responseStatus || 0}`}
                                  </span>
                                </td>
                                <td className="py-2.5 px-4 tabular-nums">{d.durationMs ?? 0} ms</td>
                                <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">
                                  {formatDate(d.createdAt)}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: QUESTION BANK & BULK IMPORT */}
              {activeTab === "questions" && (
                <div className="space-y-6">
                  {/* Live Paper Summary */}
                  <div className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-bold">Live Supabase Question Bank</h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Uploaded GATE 2027 papers grouped by Branch, Pack, and Test.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleSeedDemoMock}
                          disabled={seedingDemo}
                          className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-60"
                        >
                          {seedingDemo ? "Seeding..." : "Seed ECE Demo Mock (12 Qs)"}
                        </button>
                        <Link
                          href="/addQuestion"
                          className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 transition"
                        >
                          + Single Question Form
                        </Link>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead className="bg-slate-50 dark:bg-[#141416] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-neutral-800">
                          <tr>
                            <th className="py-3 px-4 font-semibold">Branch</th>
                            <th className="py-3 px-4 font-semibold">Pack</th>
                            <th className="py-3 px-4 font-semibold">Test</th>
                            <th className="py-3 px-4 font-semibold">Aptitude Qs</th>
                            <th className="py-3 px-4 font-semibold">Subject Qs</th>
                            <th className="py-3 px-4 font-semibold">Total Qs</th>
                            <th className="py-3 px-4 font-semibold">Total Marks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-neutral-800 tabular-nums">
                          {(questionBank?.papers || []).length === 0 ? (
                            <tr>
                              <td colSpan={7} className="py-8 text-center text-slate-500">
                                No questions uploaded yet. Use the CSV/JSON importer below or click &ldquo;Seed ECE Demo Mock&rdquo;.
                              </td>
                            </tr>
                          ) : (
                            questionBank.papers.map((p) => (
                              <tr key={`${p.domainId}-${p.packId}-${p.testId}`} className="hover:bg-slate-50 dark:hover:bg-neutral-800">
                                <td className="py-3 px-4 font-bold">{p.domainId}</td>
                                <td className="py-3 px-4">{p.packId}</td>
                                <td className="py-3 px-4 font-medium">{p.testId}</td>
                                <td className="py-3 px-4">{p.aptitudeCount}</td>
                                <td className="py-3 px-4">{p.subjectCount}</td>
                                <td className="py-3 px-4 font-semibold">{p.totalQuestions}</td>
                                <td className="py-3 px-4 font-semibold text-[#0f4c81] dark:text-sky-400">{p.totalMarks}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Bulk CSV / JSON Importer */}
                  <div className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm p-5 sm:p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold">Bulk Import Questions (CSV / JSON)</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Supports MCQ_SINGLE (+1/-0.33, +2/-0.67), MCQ_MULTIPLE (MSQ, 0 negative), and NUMERICAL (NAT exact or min-max range). Inline math supported via <code className="font-mono">$...$</code>.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => downloadSampleTemplate("csv")}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 transition"
                        >
                          ↓ Sample CSV
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadSampleTemplate("json")}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 transition"
                        >
                          ↓ Sample JSON
                        </button>
                      </div>
                    </div>

                    <form onSubmit={handleBulkImportSubmit} className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex rounded-lg border border-slate-200 dark:border-neutral-700 p-0.5 bg-slate-50 dark:bg-[#141416]">
                          {[
                            { id: "csv", label: "CSV Format" },
                            { id: "json", label: "JSON Format" },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setImportFormat(opt.id)}
                              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition ${
                                importFormat === opt.id
                                  ? "bg-[#0f4c81] dark:bg-[#1565c0] text-white"
                                  : "text-slate-600 dark:text-slate-300"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        <label className="inline-flex items-center gap-2 cursor-pointer px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 transition">
                          <span>Choose .csv / .json file</span>
                          <input
                            type="file"
                            accept=".csv,.json,text/csv,application/json"
                            onChange={handleQuestionFileSelect}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {importFileName && (
                        <p className="text-xs text-slate-500">
                          Loaded file: <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{importFileName}</span>
                        </p>
                      )}

                      <textarea
                        rows={9}
                        value={importText}
                        onChange={(e) => setImportText(e.target.value)}
                        placeholder={
                          importFormat === "csv"
                            ? "questionId,domainId,packId,testId,section,type,questionText,optionA,optionB,optionC,optionD,correctAnswers,marks,negativeMarks,difficulty\nECE-P1-T2-Q01,ECE,Pack 1,Test 2,subject,MCQ_SINGLE,Find $V_0$...,1 V,2 V,3 V,4 V,b,2,0.67,medium"
                            : '[\n  {\n    "questionId": "ECE-P1-T2-Q01",\n    "domainId": "ECE",\n    "packId": "Pack 1",\n    "testId": "Test 2",\n    "section": "subject",\n    "type": "MCQ_SINGLE",\n    "questionText": "Find $V_0$...",\n    "options": [{"optionId":"a","optionText":"1 V"},{"optionId":"b","optionText":"2 V"}],\n    "correctAnswers": ["b"],\n    "marks": 2\n  }\n]'
                        }
                        className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 p-3 font-mono text-xs leading-relaxed"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={importUpsert}
                            onChange={(e) => setImportUpsert(e.target.checked)}
                            className="rounded border-slate-300"
                          />
                          <span>Update existing Question IDs if duplicates exist (Upsert)</span>
                        </label>

                        <button
                          type="submit"
                          disabled={importingQuestions}
                          className="px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold text-white bg-[#0f4c81] hover:bg-[#0a3963] dark:bg-[#1565c0] dark:hover:bg-[#1976d2] transition disabled:opacity-60"
                        >
                          {importingQuestions ? "Importing..." : `Import ${importFormat.toUpperCase()} Questions`}
                        </button>
                      </div>

                      {importFeedback && (
                        <div
                          className={`rounded-lg border p-3.5 text-xs space-y-1.5 ${
                            importFeedback.ok
                              ? "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-500/10 dark:border-emerald-500/30 dark:text-emerald-200"
                              : "bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-500/10 dark:border-rose-500/30 dark:text-rose-200"
                          }`}
                        >
                          <p className="font-semibold">{importFeedback.message}</p>
                          {Array.isArray(importFeedback.errors) && importFeedback.errors.length > 0 && (
                            <ul className="list-disc pl-4 space-y-0.5 font-mono text-[11px]">
                              {importFeedback.errors.slice(0, 10).map((err, i) => (
                                <li key={i}>{err}</li>
                              ))}
                              {importFeedback.errors.length > 10 && (
                                <li>...and {importFeedback.errors.length - 10} more warning(s)</li>
                              )}
                            </ul>
                          )}
                        </div>
                      )}
                    </form>
                  </div>
                </div>
              )}

              {/* TAB: TIQR EVENTS TICKETS & ENROLLMENT SYNC */}
              {activeTab === "tiqr" && (
                <div className="space-y-6">
                  {/* Pending TiQr Claims Table */}
                  <div className="bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-bold">
                          Pending TiQr Events Ticket Claims (
                          {(data.pendingTiqrClaims || []).filter(
                            (c) => c.status === "verification_pending"
                          ).length}{" "}
                          awaiting verification)
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Verify candidate Booking / Ticket IDs against your TiQr Events Organizer
                          Dashboard and click Approve to unlock &amp; email their receipt.
                        </p>
                      </div>
                      <a
                        href={TIQR_SHORT_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0f4c81] hover:bg-[#0a3963] text-white transition whitespace-nowrap"
                      >
                        Open Live TiQr Page ↗
                      </a>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead className="bg-slate-50 dark:bg-[#141416] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-neutral-800">
                          <tr>
                            <th className="py-3 px-4">Candidate</th>
                            <th className="py-3 px-4">Selected Package</th>
                            <th className="py-3 px-4">Amount</th>
                            <th className="py-3 px-4">TiQr Reference / Status</th>
                            <th className="py-3 px-4">Updated</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-neutral-800">
                          {(data.pendingTiqrClaims || []).length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-10 px-4 text-center text-slate-500">
                                No pending TiQr Events ticket claims right now.
                              </td>
                            </tr>
                          ) : (
                            (data.pendingTiqrClaims || []).map((claim) => (
                              <tr
                                key={claim.id}
                                className="hover:bg-slate-50 dark:hover:bg-neutral-900 transition"
                              >
                                <td className="py-3 px-4">
                                  <p className="font-semibold text-slate-900 dark:text-white">
                                    {claim.candidateName}
                                  </p>
                                  <p className="text-xs text-slate-500">{claim.candidateEmail}</p>
                                  {claim.candidateMobile && (
                                    <p className="text-[11px] text-slate-400">
                                      +91 {claim.candidateMobile}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3 px-4 font-medium">{claim.test}</td>
                                <td className="py-3 px-4 font-bold tabular-nums">
                                  ₹{claim.amount}
                                </td>
                                <td className="py-3 px-4">
                                  {claim.tiqrReference ? (
                                    <code className="px-2 py-1 rounded bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200 font-mono text-xs font-bold">
                                      {claim.tiqrReference}
                                    </code>
                                  ) : (
                                    <span className="text-xs text-slate-400 italic">
                                      Opened checkout (no ID submitted yet)
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-xs text-slate-500">
                                  {formatDate(claim.updatedTime)}
                                </td>
                                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                                  <button
                                    type="button"
                                    disabled={actingClaimId === claim.id}
                                    onClick={() => handleTiqrClaimAction(claim.id, "approve")}
                                    className="px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-60"
                                  >
                                    {actingClaimId === claim.id ? "Working..." : "✓ Approve & Unlock"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={actingClaimId === claim.id}
                                    onClick={() => handleTiqrClaimAction(claim.id, "reject")}
                                    className="px-2.5 py-1.5 rounded-md text-xs font-semibold border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition disabled:opacity-60"
                                  >
                                    Reject
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Direct Manual Grant + Bulk TiQr CSV Sync */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <form
                      onSubmit={handleManualGrant}
                      className="lg:col-span-5 bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm p-5 space-y-4"
                    >
                      <div>
                        <h3 className="text-base font-bold">Grant / Unlock Pack Manually</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Unlock a mock pack directly for any registered IGTS candidate who booked via
                          TiQr Events.
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-neutral-300 mb-1">
                          Candidate IGTS Email *
                        </label>
                        <input
                          type="email"
                          required
                          value={grantForm.email}
                          onChange={(e) =>
                            setGrantForm((prev) => ({ ...prev, email: e.target.value }))
                          }
                          placeholder="candidate@gmail.com"
                          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 dark:text-neutral-300 mb-1">
                            GATE Stream *
                          </label>
                          <select
                            value={grantForm.branch}
                            onChange={(e) =>
                              setGrantForm((prev) => ({ ...prev, branch: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                          >
                            <option value="ECE">ECE</option>
                            <option value="Aerospace">Aerospace (AE)</option>
                            <option value="Mechanical">Mechanical (ME)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 dark:text-neutral-300 mb-1">
                            Ticket Pack *
                          </label>
                          <select
                            value={grantForm.pack}
                            onChange={(e) =>
                              setGrantForm((prev) => ({ ...prev, pack: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                          >
                            <option value="Pack 1">Pack 1 (₹120)</option>
                            <option value="Pack 2">Pack 2 (₹120)</option>
                            <option value="Pack 1 + Pack 2 (Both)">Combo Both (₹200)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 dark:text-neutral-300 mb-1">
                          TiQr Booking / Ticket ID (Optional)
                        </label>
                        <input
                          type="text"
                          value={grantForm.tiqrReference}
                          onChange={(e) =>
                            setGrantForm((prev) => ({ ...prev, tiqrReference: e.target.value }))
                          }
                          placeholder="e.g. TIQR-2308-0041"
                          className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={grantingAccess}
                        className="w-full py-2.5 rounded-lg text-sm font-semibold bg-[#0f4c81] hover:bg-[#0a3963] text-white transition disabled:opacity-60"
                      >
                        {grantingAccess ? "Unlocking..." : "Unlock Pack & Send Confirmation Mail"}
                      </button>
                    </form>

                    <form
                      onSubmit={handleSyncTiqrCsv}
                      className="lg:col-span-7 bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-bold">
                            Bulk Sync TiQr Events Attendee CSV
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Export your attendee/bookings CSV from TiQr Events and upload or paste it
                            here to unlock all matching candidates automatically.
                          </p>
                        </div>
                        <label className="px-3.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 cursor-pointer transition">
                          Upload CSV File
                          <input
                            type="file"
                            accept=".csv,text/csv"
                            onChange={handleTiqrCsvFile}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {tiqrCsvFileName && (
                        <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                          Loaded file: <code className="font-mono">{tiqrCsvFileName}</code>
                        </p>
                      )}

                      <textarea
                        rows={5}
                        value={tiqrCsvText}
                        onChange={(e) => setTiqrCsvText(e.target.value)}
                        placeholder={`email,ticket_type,booking_id\ncandidate@gmail.com,"Combo Pack: Pack 1 + Pack 2 (All 6 GATE Mocks)",TIQR-001`}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] font-mono text-xs"
                      />

                      <button
                        type="submit"
                        disabled={syncingTiqrCsv}
                        className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-60"
                      >
                        {syncingTiqrCsv ? "Syncing TiQr CSV..." : "Sync & Unlock Paid Attendees"}
                      </button>

                      {tiqrCsvFeedback && (
                        <div
                          className={`rounded-lg border p-3.5 text-xs space-y-1.5 ${
                            tiqrCsvFeedback.ok
                              ? "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200"
                              : "bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200"
                          }`}
                        >
                          <p className="font-semibold">{tiqrCsvFeedback.message}</p>
                          {tiqrCsvFeedback.unmatched?.length > 0 && (
                            <ul className="list-disc pl-4 space-y-0.5 font-mono text-[11px]">
                              {tiqrCsvFeedback.unmatched.slice(0, 12).map((u, idx) => (
                                <li key={idx}>{u}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </form>
                  </div>
                </div>
              )}

              {/* TAB 4: SUPPORT & QUICK TOOLS */}
              {activeTab === "support" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-8 bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-bold">Contact Us Support Enquiries</h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Currently emailed directly to:{" "}
                          <span className="font-mono font-semibold text-[#0f4c81] dark:text-sky-300">
                            {data.supportInbox}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {data.supportQueries.length === 0 ? (
                        <div className="p-8 text-center text-sm text-slate-500">
                          No Contact Us submissions logged in Supabase yet. All submissions are also
                          emailed to <code className="font-mono">{data.supportInbox}</code>.
                        </div>
                      ) : (
                        data.supportQueries.map((q) => (
                          <div key={q.id} className="p-4 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-bold text-sm">
                                {q.name}{" "}
                                <span className="font-normal text-xs text-slate-500">
                                  &lt;{q.email}&gt;
                                </span>
                              </p>
                              <span className="text-xs text-slate-400">{formatDate(q.createdAt)}</span>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
                              {q.message}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-4 bg-white dark:bg-[#0c0c0e] rounded-xl border border-slate-200 dark:border-neutral-800 shadow-sm p-5 space-y-3 h-fit">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                      Question Bank &amp; FAQ Shortcuts
                    </h3>
                    <div className="grid grid-cols-1 gap-2">
                      {[
                        { href: "/addQuestion", label: "Add Questions" },
                        { href: "/previewQuestion", label: "Preview Questions" },
                        { href: "/editQuestion", label: "Edit Questions" },
                        { href: "/deleteQuestion", label: "Delete Questions" },
                        { href: "/faqs", label: "View Public FAQs" },
                        { href: "/dashboard", label: "Manage FAQs in Dashboard" },
                      ].map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          className="px-4 py-2.5 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between transition"
                        >
                          <span>{item.label}</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
