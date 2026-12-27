"use client";
import NavbarLite from "@/components/NavbarLite.jsx";
import Navbar from "@/components/Navbar.jsx";
import Footer from "@/components/Footer.jsx";
import Loader from "@/components/Loader";
import Link from "next/link";
import Image from "next/image";
import React, { Suspense, useState, useEffect, useCallback, useMemo, useRef } from "react";
import tests from "@/data/tests";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { useAuthState } from "@/libs/supabase/authClient";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchCurrentUserDeduped,
  setUserDetailsPayload,
} from "@/libs/features/auth/authSlice";

function formatCountdown(seconds) {
  const s = Math.max(0, Number(seconds || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

function normalizeUrlPack(rawPack) {
  const val = String(rawPack || "").trim();
  const lower = val.toLowerCase();
  if (lower === "pack 1" || lower === "pack1") return "Pack 1";
  if (lower === "pack 2" || lower === "pack2") return "Pack 2";
  if (
    lower === "both packs" ||
    lower === "both" ||
    lower.includes("combo") ||
    (lower.includes("pack 1") && lower.includes("pack 2"))
  ) {
    return "Both Packs";
  }
  return val;
}

function EnrollContent() {
  const dispatch = useDispatch();
  const cachedUser = useSelector((state) => state.auth.userDetails?.user || null);
  const [userDetails, setUserDetails] = useState(cachedUser);
  const [user, authLoading] = useAuthState();
  const searchParams = useSearchParams();
  const testPack = useMemo(
    () => normalizeUrlPack(searchParams.get("pack")),
    [searchParams]
  );

  const pageParams = useParams();
  const pageType = typeof pageParams?.id === "string" ? pageParams.id : "";
  const testDetails = useMemo(
    () => (pageType ? tests.find((t) => t.id === pageType) || null : null),
    [pageType]
  );

  useEffect(() => {
    if (cachedUser && !userDetails) {
      setUserDetails(cachedUser);
    }
  }, [cachedUser, userDetails]);

  const router = useRouter();
  const [paymentRunning, setPaymentRunning] = useState(false);
  const [checkingPending, setCheckingPending] = useState(false);
  const [activeSession, setActiveSession] = useState(null);
  const [guardSecondsLeft, setGuardSecondsLeft] = useState(0);
  const [isRegistrationSuccess, setIsRegistrationSuccess] = useState(false);
  const autoCheckedKeyRef = useRef("");
  const paymentWindowRef = useRef(null);
  const activeSessionRef = useRef(null);
  const notifiedCancelUidRef = useRef("");

  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  const closePaymentWindow = useCallback(() => {
    const win = paymentWindowRef.current;
    paymentWindowRef.current = null;
    if (win && !win.closed) {
      try {
        win.close();
      } catch {
        // Ignore cross-origin close errors if any
      }
    }
  }, []);

  const getUser = useCallback(
    async (id, { force = false } = {}) => {
      if (!id) return;
      try {
        const resjson = await fetchCurrentUserDeduped({ uid: id, force });
        if (resjson?.user) {
          setUserDetails(resjson.user);
          dispatch(setUserDetailsPayload(resjson));
        } else if (resjson?.msg === "No user found") {
          router.push("/sign-up?oauth=google");
        } else {
          toast.error("Failed to get user details.");
        }
      } catch (error) {
        console.error("Error fetching user details:", error);
      }
    },
    [router, dispatch]
  );

  useEffect(() => {
    if (user?.uid) {
      getUser(user.uid);
    } else if (!authLoading) {
      toast.error("Please sign up / sign in first");
      router.push("/sign-in");
    }
  }, [user, authLoading, router, getUser]);

  const isValidPack = testPack === "Pack 1" || testPack === "Pack 2" || testPack === "Both Packs";

  const formattedPack = (() => {
    if (testPack === "Pack 1") return "Pack 1";
    if (testPack === "Pack 2") return "Pack 2";
    if (testPack === "Both Packs") return "Pack 1 + Pack 2 (Both)";
    return testPack || "N/A";
  })();

  const targetTestString =
    testDetails && isValidPack ? `${testDetails.title}, ${formattedPack}` : null;

  // Reset active session immediately whenever candidate switches branch or ₹120 / ₹200 package
  useEffect(() => {
    setActiveSession(null);
    setGuardSecondsLeft(0);
  }, [targetTestString]);

  const alreadyOwned = useMemo(() => {
    if (!userDetails?.registeredTests || !testDetails || !isValidPack) return false;
    const normalizePack = (pack) => (pack?.includes("Both") ? "Pack 1 + Pack 2" : pack);
    const selectedNormalized =
      testPack === "Both Packs" ? "Pack 1 + Pack 2" : normalizePack(testPack);

    for (const reg of userDetails.registeredTests) {
      const [regName, regPack] = (reg.test || "").split(", ");
      const regNormalized = normalizePack(regPack || "");
      if (testDetails.title === regName) {
        if (
          selectedNormalized === "Pack 1 + Pack 2" &&
          (regNormalized === "Pack 1" || regNormalized === "Pack 2")
        ) {
          return true;
        }
        if (
          regNormalized === "Pack 1 + Pack 2" &&
          (selectedNormalized === "Pack 1" || selectedNormalized === "Pack 2")
        ) {
          return true;
        }
        if (selectedNormalized === regNormalized) {
          return true;
        }
      }
    }
    return false;
  }, [userDetails, testDetails, isValidPack, testPack]);

  const triggerSuccessState = useCallback(() => {
    closePaymentWindow();
    if (typeof window !== "undefined") {
      try {
        window.focus();
      } catch {}
    }
    setActiveSession(null);
    setGuardSecondsLeft(0);
    setIsRegistrationSuccess(true);
    import("canvas-confetti")
      .then((mod) => {
        const fire = mod.default || mod;
        fire({
          particleCount: 110,
          spread: 75,
          origin: { x: 0.5, y: 0.5 },
          colors: ["#f59e0b", "#0f4c81", "#10b981"],
        });
      })
      .catch(() => {});
  }, [closePaymentWindow]);

  const verifyTiqrStatus = useCallback(
    async ({ silent = false } = {}) => {
      if (!targetTestString || !userDetails || isRegistrationSuccess) return;
      if (!silent) setCheckingPending(true);
      const currentSession = activeSessionRef.current;
      try {
        const res = await fetch("/api/payments/reconcile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            test: targetTestString,
            activeBookingUid: currentSession?.bookingUid || null,
          }),
        });
        const data = await res.json().catch(() => ({}));

        if (res.ok && data?.recovered) {
          toast.success(data.message || "Payment confirmed! Your mock pack is unlocked.");
          if (user?.uid) await getUser(user.uid, { force: true });
          triggerSuccessState();
          return;
        }

        if (data?.cancelledOrFailed || (currentSession && !data?.activeSession)) {
          const cancelledUid =
            currentSession?.bookingUid || data?.failedBookingId || "cancelled";
          closePaymentWindow();
          if (typeof window !== "undefined") {
            try {
              window.focus();
            } catch {}
          }
          setActiveSession(null);
          setGuardSecondsLeft(0);
          if (notifiedCancelUidRef.current !== cancelledUid) {
            notifiedCancelUidRef.current = cancelledUid;
            toast(
              "Payment cancelled. Click Continue to Payment whenever you want to start a fresh checkout.",
              { icon: "↺" }
            );
          }
          return;
        }

        if (data?.activeSession && data.activeSession.test === targetTestString) {
          setActiveSession(data.activeSession);
        } else {
          setActiveSession(null);
          setGuardSecondsLeft(0);
        }

        if (!silent) {
          toast(
            data?.message ||
              "Payment not yet confirmed by TiQr Events. If you just paid via UPI/Card, wait a few seconds and check again.",
            { icon: "ℹ️" }
          );
        }
      } catch {
        if (!silent) {
          toast.error("Unable to reach TiQr verification service right now.");
        }
      } finally {
        if (!silent) setCheckingPending(false);
      }
    },
    [
      targetTestString,
      userDetails,
      isRegistrationSuccess,
      user,
      getUser,
      triggerSuccessState,
      closePaymentWindow,
    ]
  );

  // Initial silent check when page loads
  useEffect(() => {
    if (!userDetails || !targetTestString || alreadyOwned || isRegistrationSuccess) return;
    const key = `${userDetails._id || userDetails.id || ""}:${targetTestString}`;
    if (autoCheckedKeyRef.current === key) return;
    autoCheckedKeyRef.current = key;
    verifyTiqrStatus({ silent: true });
  }, [userDetails, targetTestString, alreadyOwned, isRegistrationSuccess, verifyTiqrStatus]);

  // Live 5-minute Double-Pay Guard countdown timer
  useEffect(() => {
    if (!activeSession?.guardExpiresAt) {
      setGuardSecondsLeft(0);
      return;
    }
    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.ceil((new Date(activeSession.guardExpiresAt).getTime() - Date.now()) / 1000)
      );
      setGuardSecondsLeft(diff);
    };
    updateTimer();
    const id = setInterval(updateTimer, 1000);
    return () => clearInterval(id);
  }, [activeSession]);

  // Auto-poll TiQr every 2.5s while an active payment window/session exists so cancellation or payment resolves immediately
  useEffect(() => {
    if (!activeSession?.bookingUid || alreadyOwned || isRegistrationSuccess) return;

    // Auto-poll every 1.5s while an active payment window/session exists so cancellation or payment resolves immediately
    const pollInterval = setInterval(() => {
      verifyTiqrStatus({ silent: true });
    }, 1500);

    const handleReturnFocus = () => {
      if (document.visibilityState === "visible") {
        verifyTiqrStatus({ silent: true });
      }
    };

    window.addEventListener("focus", handleReturnFocus);
    document.addEventListener("visibilitychange", handleReturnFocus);

    return () => {
      clearInterval(pollInterval);
      window.removeEventListener("focus", handleReturnFocus);
      document.removeEventListener("visibilitychange", handleReturnFocus);
    };
  }, [activeSession, alreadyOwned, isRegistrationSuccess, verifyTiqrStatus]);

  function calculateDiscountedPrice(originalPrice, discount) {
    return Math.round(originalPrice - originalPrice * discount);
  }

  const totalAmount = () => {
    if (!testDetails) return 0;
    if (testPack === "Pack 1" || testPack === "Pack 2") return testDetails.pricePerPack;
    if (testPack === "Both Packs") return testDetails.pricePerPack * 2;
    return 0;
  };

  const totalAmountAfterDiscount = () => {
    if (!testDetails) return 0;
    if (testPack === "Pack 1" || testPack === "Pack 2") {
      return calculateDiscountedPrice(testDetails.pricePerPack, testDetails.discountRate);
    }
    if (testPack === "Both Packs") {
      return calculateDiscountedPrice(testDetails.pricePerPack * 2, testDetails.comboDiscountRate);
    }
    return 0;
  };

  const discountedAmount = () => Math.max(0, totalAmount() - totalAmountAfterDiscount());

  const paymentReturnStatus = searchParams.get("payment_status") || "";

  // Handle instant redirect back from Easebuzz payment gateway (cancel or complete)
  useEffect(() => {
    if (!paymentReturnStatus || !testDetails || !isValidPack) return;
    const cleanUrl = `/tests/${testDetails.id}/enroll?pack=${encodeURIComponent(testPack)}`;
    if (typeof window !== "undefined") {
      try {
        window.history.replaceState({}, "", cleanUrl);
      } catch {}
    }
    if (paymentReturnStatus === "cancelled") {
      setActiveSession(null);
      setGuardSecondsLeft(0);
      toast("Payment cancelled. You can try again anytime.");
    } else if (paymentReturnStatus === "success" || paymentReturnStatus === "returned") {
      verifyTiqrStatus({ silent: true });
    }
  }, [paymentReturnStatus, testDetails, isValidPack, testPack, verifyTiqrStatus]);

  const handleContinueToTiqr = async ({ forceNew = false } = {}) => {
    if (paymentRunning || !testDetails || !isValidPack || !userDetails || alreadyOwned) return;

    setPaymentRunning(true);
    const toastId = toast.loading("Connecting to secure payment gateway...");

    const returnPath = `/tests/${testDetails.id}/enroll?pack=${encodeURIComponent(testPack)}`;

    try {
      const response = await fetch("/api/payments/tiqr/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          test: targetTestString,
          forceNew,
          returnPath,
        }),
      });

      const data = await response.json().catch(() => ({}));
      toast.dismiss(toastId);

      if (!response.ok) {
        toast.error(data?.message || "Could not initialize payment.");
        setPaymentRunning(false);
        return;
      }

      if (data.alreadyCompleted) {
        toast.success(data.message || "Payment already confirmed! Unlocking your pack...");
        setPaymentRunning(false);
        if (user?.uid) await getUser(user.uid, { force: true });
        triggerSuccessState();
        return;
      }

      if (!data.paymentUrl) {
        toast.error("Payment link could not be generated. Please retry.");
        setPaymentRunning(false);
        return;
      }

      // Open Easebuzz payment gateway directly in the same browser window (full-screen desktop/mobile layout)
      window.location.href = data.paymentUrl;
    } catch {
      toast.dismiss(toastId);
      toast.error("Unable to reach payment gateway. Please check your connection.");
      setPaymentRunning(false);
    }
  };

  if (!pageType) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-black">
        <NavbarLite />
        <div className="flex-1 flex items-center justify-center min-h-[560px] py-20">
          <Loader />
        </div>
        <Footer />
      </div>
    );
  }

  if (!testDetails || !isValidPack) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-black">
        <NavbarLite />
        <div className="flex-1 flex flex-col items-center justify-center px-4 text-center py-20">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Invalid Package Selected
          </h1>
          <p className="text-slate-600 dark:text-neutral-400 mt-2 text-sm">
            Please select a valid branch and pack from the GATE 2027 tests page.
          </p>
          <Link
            href="/tests"
            className="mt-6 px-5 py-2.5 rounded-lg bg-[#0f4c81] text-white text-sm font-semibold hover:bg-[#1a6bb5] transition"
          >
            Browse Test Packages
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  if (isRegistrationSuccess) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-black">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="flex flex-col items-center px-8 sm:px-10 py-10 rounded-2xl shadow-sm border border-emerald-200 dark:border-emerald-800/60 bg-white dark:bg-[#0c0c0e] max-w-xl w-full text-center">
            <Image
              src="/images/successTick.svg"
              width={64}
              height={64}
              alt="Success"
              className="mb-4"
            />
            <h1 className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mb-2">
              Registration Confirmed
            </h1>
            <p className="text-sm text-slate-600 dark:text-neutral-300 mb-6 leading-relaxed">
              You are enrolled in{" "}
              <strong>
                {testDetails.title} ({formattedPack})
              </strong>{" "}
              for GATE 2027. A confirmation receipt has been sent to{" "}
              <strong>{userDetails?.email}</strong>.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link
                className="px-5 py-2.5 bg-emerald-700 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 transition"
                href="/registered-tests"
              >
                Open My Mock Tests
              </Link>
              <Link
                className="px-5 py-2.5 bg-slate-100 dark:bg-neutral-900 text-slate-700 dark:text-neutral-200 text-sm font-semibold rounded-lg hover:bg-slate-200 dark:hover:bg-neutral-800 border border-slate-200 dark:border-neutral-700 transition"
                href="/dashboard"
              >
                Go to Dashboard
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const appliedDiscountPercent = Math.round(
    (testPack === "Both Packs" ? testDetails.comboDiscountRate : testDetails.discountRate) * 100
  );
  const payableAmount = totalAmountAfterDiscount();
  const mockCount = testPack === "Both Packs" ? 6 : 3;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-[#09090b] text-slate-900 dark:text-neutral-100">
      <NavbarLite />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Minimal Breadcrumb & Page Heading */}
        <div className="mb-8 pb-5 border-b border-slate-200 dark:border-neutral-800/90">
          <nav
            aria-label="Breadcrumb"
            className="text-xs flex flex-wrap items-center gap-1.5 text-slate-500 dark:text-neutral-400 mb-2.5"
          >
            <Link href="/tests" className="hover:text-slate-900 dark:hover:text-white transition">
              Mock Tests
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href={`/tests/${testDetails.id}`}
              className="hover:text-slate-900 dark:hover:text-white transition"
            >
              {testDetails.shortName}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 dark:text-neutral-200 font-medium">Checkout</span>
          </nav>
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-white">
              Complete Enrollment
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-neutral-400">
              IGTS GATE 2027 · IIST Thiruvananthapuram
            </p>
          </div>
        </div>

        {/* Clean Two-Column Checkout Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN: ITEMIZED ORDER SUMMARY & CANDIDATE INFO */}
          <div className="lg:col-span-5 space-y-6">
            <section className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#111215] overflow-hidden">
              {/* Selected Package Row */}
              <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-neutral-800/90 flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900 flex items-center justify-center p-1.5 flex-shrink-0">
                  <Image
                    src={testDetails.imageUrl}
                    width={32}
                    height={32}
                    alt={testDetails.shortName}
                    className="object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                      {testDetails.title}
                    </h2>
                    <span className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                      ₹{payableAmount}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                    {formattedPack} · {mockCount} Full-Length CBT Mocks
                  </p>
                  <Link
                    href={`/tests/${testDetails.id}`}
                    className="inline-block mt-2 text-xs font-medium text-[#0f4c81] dark:text-sky-400 hover:underline"
                  >
                    Change package
                  </Link>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="p-5 sm:p-6 space-y-2.5 text-sm tabular-nums">
                <div className="flex justify-between text-slate-600 dark:text-neutral-400">
                  <span>Package Fee</span>
                  <span className="line-through text-slate-400 dark:text-neutral-500">
                    ₹{totalAmount()}.00
                  </span>
                </div>
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Launch Discount ({appliedDiscountPercent}%)</span>
                  <span>− ₹{discountedAmount()}.00</span>
                </div>
                <div className="pt-3 mt-1 border-t border-slate-200 dark:border-neutral-800 flex justify-between items-baseline">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    Total Payable
                  </span>
                  <span className="text-xl font-bold text-slate-900 dark:text-white">
                    ₹{payableAmount}.00
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-neutral-500 pt-1 leading-relaxed">
                  Applicable payment gateway fee (~3% + GST) is shown on the payment screen before
                  confirmation.
                </p>
              </div>
            </section>

            {/* Candidate Profile Summary */}
            <section className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#111215] p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400">
                  Candidate Details
                </h3>
                <Link
                  href="/dashboard"
                  className="text-xs font-medium text-[#0f4c81] dark:text-sky-400 hover:underline"
                >
                  Edit
                </Link>
              </div>
              <dl className="divide-y divide-slate-100 dark:divide-neutral-800/80 text-xs sm:text-sm">
                <div className="py-2 flex justify-between items-center gap-4 min-h-[36px]">
                  <dt className="text-slate-500 dark:text-neutral-400">Name</dt>
                  <dd className="font-medium text-slate-900 dark:text-neutral-100 text-right">
                    {userDetails ? (
                      userDetails.name
                    ) : (
                      <span className="inline-block h-4 w-28 rounded bg-slate-200/80 dark:bg-neutral-800 animate-pulse align-middle" />
                    )}
                  </dd>
                </div>
                <div className="py-2 flex justify-between items-center gap-4 min-h-[36px]">
                  <dt className="text-slate-500 dark:text-neutral-400">Email</dt>
                  <dd className="font-medium text-slate-900 dark:text-neutral-100 text-right break-all">
                    {userDetails ? (
                      userDetails.email
                    ) : (
                      <span className="inline-block h-4 w-40 rounded bg-slate-200/80 dark:bg-neutral-800 animate-pulse align-middle" />
                    )}
                  </dd>
                </div>
                <div className="py-2 flex justify-between items-center gap-4 min-h-[36px]">
                  <dt className="text-slate-500 dark:text-neutral-400">Phone</dt>
                  <dd className="font-mono text-xs text-slate-900 dark:text-neutral-100 text-right">
                    {userDetails ? (
                      userDetails.mobile
                    ) : (
                      <span className="inline-block h-4 w-24 rounded bg-slate-200/80 dark:bg-neutral-800 animate-pulse align-middle" />
                    )}
                  </dd>
                </div>
                <div className="py-2 flex justify-between items-center gap-4 min-h-[36px]">
                  <dt className="text-slate-500 dark:text-neutral-400">Stream</dt>
                  <dd className="font-medium text-slate-900 dark:text-neutral-100 text-right">
                    {userDetails ? (
                      <>
                        {userDetails.branch}
                        {userDetails.college ? ` · ${userDetails.college}` : ""}
                      </>
                    ) : (
                      <span className="inline-block h-4 w-32 rounded bg-slate-200/80 dark:bg-neutral-800 animate-pulse align-middle" />
                    )}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {/* RIGHT COLUMN: PAYMENT ACTION PANEL */}
          <div className="lg:col-span-7">
            <section className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#111215] p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Payment Method
                </h2>
                <p className="text-sm text-slate-600 dark:text-neutral-400 leading-relaxed">
                  Proceed to the encrypted payment gateway to complete your fee via UPI, Card, or
                  NetBanking. Your mock test pack activates automatically as soon as payment is
                  confirmed.
                </p>
              </div>

              {/* Supported Payment Instruments (Clean Monochrome SVGs) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  {
                    title: "UPI Apps",
                    sub: "GPay, PhonePe, Paytm",
                    icon: (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-4 h-4"
                      >
                        <rect x="6" y="2" width="12" height="20" rx="2" />
                        <line x1="12" y1="18" x2="12.01" y2="18" />
                      </svg>
                    ),
                  },
                  {
                    title: "UPI QR",
                    sub: "Scan & pay",
                    icon: (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-4 h-4"
                      >
                        <rect x="3" y="3" width="7" height="7" rx="1" />
                        <rect x="14" y="3" width="7" height="7" rx="1" />
                        <rect x="3" y="14" width="7" height="7" rx="1" />
                        <path d="M14 14h3v3h-3zM19 19h2v2h-2zM19 14h2v2h-2zM14 19h2v2h-2z" />
                      </svg>
                    ),
                  },
                  {
                    title: "Cards",
                    sub: "Visa, Mastercard, RuPay",
                    icon: (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-4 h-4"
                      >
                        <rect x="2" y="5" width="20" height="14" rx="2" />
                        <line x1="2" y1="10" x2="22" y2="10" />
                      </svg>
                    ),
                  },
                  {
                    title: "NetBanking",
                    sub: "All major banks",
                    icon: (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-4 h-4"
                      >
                        <path d="M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M2 18h20M12 3l9 7H3l9-7z" />
                      </svg>
                    ),
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50/70 dark:bg-neutral-900/50 p-3 space-y-1.5"
                  >
                    <div className="text-slate-700 dark:text-neutral-300" aria-hidden="true">
                      {item.icon}
                    </div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400 leading-snug">
                      {item.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* Active Payment Session Bar (shown only while a payment window is live) */}
              {activeSession && !alreadyOwned && (
                <div className="rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-900/80 p-4 space-y-3 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </span>
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {guardSecondsLeft > 0
                          ? "Awaiting payment confirmation"
                          : "Payment session timed out"}
                      </p>
                    </div>
                    {guardSecondsLeft > 0 && (
                      <span className="font-mono text-xs font-semibold text-slate-600 dark:text-neutral-300 tabular-nums">
                        {formatCountdown(guardSecondsLeft)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-neutral-400 leading-relaxed">
                    Reference:{" "}
                    <span className="font-mono text-slate-800 dark:text-neutral-200">
                      {activeSession.tiqrBookingId || activeSession.orderId}
                    </span>
                    . This page updates automatically once your transaction succeeds or is
                    cancelled.
                  </p>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      disabled={checkingPending}
                      onClick={() => verifyTiqrStatus({ silent: false })}
                      className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:opacity-90 transition disabled:opacity-60"
                    >
                      {checkingPending ? "Checking..." : "Check Status"}
                    </button>
                    <button
                      type="button"
                      disabled={paymentRunning}
                      onClick={() => handleContinueToTiqr({ forceNew: true })}
                      className="px-3.5 py-1.5 rounded-md text-xs font-medium border border-slate-300 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 transition disabled:opacity-60"
                    >
                      New Payment Link
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closePaymentWindow();
                        setActiveSession(null);
                        setGuardSecondsLeft(0);
                        toast("Payment session dismissed.");
                      }}
                      className="px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white transition"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Primary Payment CTA */}
              {alreadyOwned ? (
                <Link
                  href="/registered-tests"
                  className="w-full py-3.5 px-5 rounded-lg text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 transition flex items-center justify-center"
                >
                  Already Enrolled · Go to My Mock Tests →
                </Link>
              ) : (
                <div className="space-y-3.5">
                  <button
                    type="button"
                    disabled={paymentRunning || !userDetails}
                    onClick={() => handleContinueToTiqr({ forceNew: false })}
                    className={`w-full py-3.5 px-5 rounded-lg text-sm font-semibold transition flex items-center justify-center gap-2 ${
                      paymentRunning || !userDetails
                        ? "bg-slate-400 dark:bg-neutral-700 text-white cursor-wait"
                        : "bg-[#0f4c81] hover:bg-[#1a6bb5] text-white dark:bg-white dark:hover:bg-neutral-200 dark:text-neutral-950 shadow-sm"
                    }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-4 h-4"
                      aria-hidden="true"
                    >
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span className="tabular-nums">
                      {paymentRunning
                        ? "Opening Payment Gateway..."
                        : !userDetails
                        ? `Preparing Checkout · ₹${payableAmount}.00`
                        : activeSession && guardSecondsLeft > 0
                        ? `Resume Payment · ₹${payableAmount}.00`
                        : `Pay ₹${payableAmount}.00 Securely`}
                    </span>
                  </button>

                  {/* Quiet Security & Manual Recheck Footer */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500 dark:text-neutral-400 pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <path d="m9 12 2 2 4-4" />
                      </svg>
                      <span>SSL Encrypted · Payments by TiQr</span>
                    </span>
                    {!activeSession && (
                      <button
                        type="button"
                        disabled={checkingPending}
                        onClick={() => verifyTiqrStatus({ silent: false })}
                        className="font-medium text-slate-700 dark:text-neutral-300 hover:text-[#0f4c81] dark:hover:text-white underline underline-offset-2 text-left sm:text-right disabled:opacity-60"
                      >
                        {checkingPending ? "Checking payment..." : "Already paid? Verify status"}
                      </button>
                    )}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-500 dark:text-neutral-500 leading-relaxed pt-4 border-t border-slate-100 dark:border-neutral-800/80">
                By completing this enrollment, you agree to the IGTS Dhanak 2027{" "}
                <Link
                  href="/terms-of-use"
                  className="text-slate-700 dark:text-neutral-300 hover:underline font-medium"
                >
                  Terms &amp; Conditions
                </Link>
                ,{" "}
                <Link
                  href="/privacy-policy"
                  className="text-slate-700 dark:text-neutral-300 hover:underline font-medium"
                >
                  Privacy Policy
                </Link>
                , and{" "}
                <Link
                  href="/terms-of-use#refund-policy"
                  className="text-slate-700 dark:text-neutral-300 hover:underline font-medium"
                >
                  Refund Policy
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function Enroll() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-black">
          <NavbarLite />
          <div className="flex-1 flex items-center justify-center min-h-[560px] py-20">
            <Loader />
          </div>
          <Footer />
        </div>
      }
    >
      <EnrollContent />
    </Suspense>
  );
}
