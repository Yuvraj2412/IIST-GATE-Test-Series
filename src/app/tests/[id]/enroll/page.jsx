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
import confetti from "canvas-confetti";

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
  const [userDetails, setUserDetails] = useState(null);
  const [user, authLoading] = useAuthState();
  const searchParams = useSearchParams();
  const testPack = useMemo(
    () => normalizeUrlPack(searchParams.get("pack")),
    [searchParams]
  );

  const pageParams = useParams();
  const pageType = typeof pageParams?.id === "string" ? pageParams.id : "";
  const [testDetails, setTestDetails] = useState(null);
  const [loadingPage, setLoadingPage] = useState(true);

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
    async (id) => {
      if (!id) return;
      try {
        const res = await fetch("/api/getUser", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: id }),
        });
        const resjson = await res.json();
        if (res.status === 200 && resjson.user) {
          setUserDetails(resjson.user);
        } else if (resjson.msg === "No user found") {
          router.push("/sign-up?oauth=google");
        } else {
          toast.error("Failed to get user details.");
        }
      } catch (error) {
        console.error("Error fetching user details:", error);
      }
    },
    [router]
  );

  useEffect(() => {
    if (user?.uid) {
      getUser(user.uid);
    } else if (!authLoading) {
      toast.error("Please sign up / sign in first");
      router.push("/sign-in");
    }
  }, [user, authLoading, router, getUser]);

  useEffect(() => {
    if (!pageType) return;
    setLoadingPage(true);
    const found = tests.find((t) => t.id === pageType) || null;
    setTestDetails(found);
    setLoadingPage(false);
  }, [pageType]);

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
    confetti({
      particleCount: 110,
      spread: 75,
      origin: { x: 0.5, y: 0.5 },
      colors: ["#f59e0b", "#0f4c81", "#10b981"],
    });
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
          if (user?.uid) await getUser(user.uid);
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

    const pollInterval = setInterval(() => {
      verifyTiqrStatus({ silent: true });
    }, 2500);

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

  const openManagedCheckoutWindow = () => {
    if (typeof window === "undefined") return null;
    closePaymentWindow();
    const isDesktop = window.innerWidth >= 768;
    const width = 560;
    const height = 740;
    const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
    const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));
    const features = isDesktop
      ? `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
      : undefined;

    const win = features
      ? window.open("about:blank", "igts_tiqr_checkout", features) ||
        window.open("about:blank", "_blank")
      : window.open("about:blank", "_blank");

    if (win) {
      paymentWindowRef.current = win;
      try {
        win.document.title = "Connecting to TiQr Events Secure Checkout...";
        win.document.body.innerHTML =
          '<div style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#090a0f;color:#f8fafc;"><div style="text-align:center;padding:24px;"><p style="font-size:18px;font-weight:700;margin:0 0 8px;">Redirecting to Official TiQr Events Checkout...</p><p style="font-size:13px;color:#94a3b8;margin:0;">Prefilling your IGTS candidate profile. Please wait...</p></div></div>';
      } catch {
        // Ignore cross-window DOM write issues
      }
    }
    return win;
  };

  const handleContinueToTiqr = async ({ forceNew = false } = {}) => {
    if (paymentRunning || !testDetails || !isValidPack || !userDetails || alreadyOwned) return;

    setPaymentRunning(true);
    const toastId = toast.loading(
      forceNew
        ? "Generating a fresh TiQr Events payment link..."
        : "Connecting to TiQr Events payment gateway..."
    );

    // Open managed checkout window synchronously in click gesture (without noopener so we can auto-close on cancel/complete)
    const paymentWindow = openManagedCheckoutWindow();

    try {
      const response = await fetch("/api/payments/tiqr/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          test: targetTestString,
          forceNew,
        }),
      });

      const data = await response.json().catch(() => ({}));
      toast.dismiss(toastId);

      if (!response.ok) {
        closePaymentWindow();
        toast.error(data?.message || "Could not initialize TiQr payment.");
        setPaymentRunning(false);
        return;
      }

      if (data.alreadyCompleted) {
        closePaymentWindow();
        toast.success(data.message || "Payment already confirmed! Unlocking your pack...");
        setPaymentRunning(false);
        if (user?.uid) await getUser(user.uid);
        triggerSuccessState();
        return;
      }

      if (!data.paymentUrl) {
        closePaymentWindow();
        toast.error("TiQr payment link could not be generated. Please retry.");
        setPaymentRunning(false);
        return;
      }

      notifiedCancelUidRef.current = "";
      setActiveSession(data);

      if (paymentWindow && !paymentWindow.closed) {
        paymentWindow.location.replace(data.paymentUrl);
        try {
          paymentWindow.focus();
        } catch {}
      } else {
        window.location.href = data.paymentUrl;
      }

      toast.success(
        data.reusedGuardSession
          ? "Resumed your active 5-minute TiQr payment session!"
          : "TiQr Events payment window opened! Complete payment or cancel anytime."
      );
    } catch {
      toast.dismiss(toastId);
      closePaymentWindow();
      toast.error("Unable to reach TiQr Events gateway. Please check your connection.");
    } finally {
      setPaymentRunning(false);
    }
  };

  if (loadingPage || (!userDetails && !authLoading)) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-black">
        <NavbarLite />
        <div className="flex-1 flex items-center justify-center py-20">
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
            className="mt-6 px-5 py-2.5 rounded-lg bg-[#0f4c81] text-white text-sm font-semibold hover:bg-[#0a3963] transition"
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
    <div className="min-h-screen flex flex-col bg-[#f8fafc] dark:bg-black text-slate-900 dark:text-neutral-100">
      <NavbarLite />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Header */}
        <div className="mb-8">
          <div className="text-xs sm:text-sm flex flex-wrap items-center gap-2 text-slate-500 dark:text-neutral-400 mb-2">
            <Link href="/" className="hover:text-slate-900 dark:hover:text-white transition">
              Home
            </Link>
            <span>/</span>
            <Link href="/tests" className="hover:text-slate-900 dark:hover:text-white transition">
              Mock Tests
            </Link>
            <span>/</span>
            <Link
              href={`/tests/${testDetails.id}`}
              className="hover:text-slate-900 dark:hover:text-white transition"
            >
              {testDetails.shortName}
            </Link>
            <span>/</span>
            <span className="text-slate-900 dark:text-neutral-200 font-medium">
              Secure Payment Gateway
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Secure Payment Gateway
          </h1>
          <p className="text-sm text-slate-600 dark:text-neutral-400 mt-1">
            Review your IGTS GATE 2027 mock package and continue to the official TiQr Events
            payment portal.
          </p>
        </div>

        {/* Dhanak-Style Two-Card TiQr Portal Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT COLUMN: ORDER SUMMARY + PREFILLED REGISTRANT DETAILS */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#0d0e12] p-6 shadow-sm space-y-5">
              {/* Top Summary Header */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
                    Order Summary
                  </p>
                  <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                    1 package selected
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
                    Total Payable
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                    ₹{payableAmount}
                  </p>
                </div>
              </div>

              {/* Selected Package Pill */}
              <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-[#13151b] p-4 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    GATE 2027 — {testDetails.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">
                    Qty: 1 · {formattedPack} ({mockCount} Full-Length Mocks)
                  </p>
                  <Link
                    href={`/tests/${testDetails.id}`}
                    className="inline-block text-[11px] font-semibold text-[#0f4c81] dark:text-amber-400 hover:underline pt-0.5"
                  >
                    Change Package →
                  </Link>
                </div>
                <span className="text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums whitespace-nowrap">
                  ₹{payableAmount}
                </span>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2 text-xs sm:text-sm tabular-nums pt-1 border-t border-slate-200 dark:border-neutral-800">
                <div className="flex justify-between text-slate-500 dark:text-neutral-400">
                  <span>Original Fee</span>
                  <span className="line-through">₹{totalAmount()}</span>
                </div>
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
                  <span>Launch Discount ({appliedDiscountPercent}% Off)</span>
                  <span>- ₹{discountedAmount()}</span>
                </div>
                <div className="flex justify-between items-baseline pt-2 border-t border-slate-200 dark:border-neutral-800">
                  <span className="font-bold text-slate-900 dark:text-white">Amount Payable</span>
                  <span className="text-lg font-extrabold text-amber-600 dark:text-amber-400">
                    ₹{payableAmount}.00
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-neutral-500">
                  * Standard TiQr Events gateway convenience fee (~3% + GST) applies on checkout.
                </p>
              </div>

              {/* Registrant Details (Prefilled in TiQR) */}
              <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-[#13151b] p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-neutral-400">
                    Registrant Details (Prefilled in TiQr)
                  </p>
                  <Link
                    href="/dashboard"
                    className="text-[11px] font-semibold text-[#0f4c81] dark:text-amber-400 hover:underline"
                  >
                    Edit
                  </Link>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {userDetails?.name}
                </p>
                <p className="text-xs text-slate-600 dark:text-neutral-300 break-all">
                  {userDetails?.email}
                </p>
                <p className="text-xs text-slate-600 dark:text-neutral-300 font-mono">
                  {userDetails?.mobile}
                </p>
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  {userDetails?.college} · {userDetails?.branch}
                </p>
              </div>
            </div>

            {/* Bottom Security Note Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#0d0e12] p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-neutral-400 leading-relaxed shadow-sm">
              <span className="text-amber-500 text-base leading-none mt-0.5" aria-hidden="true">
                🔒
              </span>
              <p>
                Payments are processed on <strong>TiQr Events&apos;</strong> official hosted
                checkout and verified server-to-server via TiQr booking confirmation and webhook
                before unlocking your IGTS mock test pack.
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: OFFICIAL TIQR EVENTS PORTAL */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 dark:border-neutral-800 bg-white dark:bg-[#0d0e12] p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                  <span aria-hidden="true">🛡️</span>
                  <span>Official TiQr Events Portal</span>
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Complete Your Payment
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-neutral-400 leading-relaxed">
                  Complete payment within <strong>5 minutes</strong> after opening TiQr. If a
                  UPI/bank debit settles right at the boundary, our webhook and server-to-server
                  verification checks still unlock your mock tests automatically.
                </p>
              </div>

              {/* Payment Options on TiQR Portal (4 Tiles) */}
              <div className="space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">
                  Payment Options on TiQr Portal
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    {
                      icon: "📱",
                      title: "UPI Apps",
                      sub: "GPay, PhonePe, Paytm",
                    },
                    {
                      icon: "🔳",
                      title: "UPI QR",
                      sub: "Scan & pay instantly",
                    },
                    {
                      icon: "💳",
                      title: "Cards",
                      sub: "Visa, Mastercard, RuPay",
                    },
                    {
                      icon: "🏦",
                      title: "NetBanking",
                      sub: "Major Indian banks",
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-[#13151b] p-3.5 space-y-1.5"
                    >
                      <span className="text-base block" aria-hidden="true">
                        {item.icon}
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-neutral-400 leading-snug">
                        {item.sub}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Verification Pipeline Box */}
              <div className="rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-[#13151b] p-4 space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-neutral-400">
                  Verification Pipeline
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-semibold text-slate-700 dark:text-neutral-200">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                      ✓
                    </span>
                    <span>1. TiQr Booking API</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                      ✓
                    </span>
                    <span>2. 5-Min Double-Pay Guard</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                      ✓
                    </span>
                    <span>3. Webhook + Auto-Unlock</span>
                  </div>
                </div>
              </div>

              {/* Active 5-Minute Guard Session Banner (when initiated) */}
              {activeSession && !alreadyOwned && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-3 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="font-bold text-amber-950 dark:text-amber-200">
                        {guardSecondsLeft > 0
                          ? "Active TiQr Payment Session Running"
                          : "Previous Payment Window Elapsed"}
                      </p>
                      <p className="text-xs text-amber-800 dark:text-amber-300/90 font-mono">
                        Booking ID: {activeSession.tiqrBookingId || activeSession.orderId}
                      </p>
                    </div>
                    {guardSecondsLeft > 0 && (
                      <span className="px-3 py-1 rounded-full font-mono text-xs font-bold bg-amber-200/80 dark:bg-amber-900/70 text-amber-950 dark:text-amber-100">
                        ⏱ {formatCountdown(guardSecondsLeft)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-amber-900 dark:text-amber-200/90 leading-relaxed">
                    {guardSecondsLeft > 0
                      ? "We are automatically checking TiQr Events every few seconds. As soon as your UPI/Card payment succeeds on the Easebuzz tab, this page will unlock your mock tests automatically."
                      : "If your payment was debited, click Verify Payment Status below. Otherwise, click Start Fresh Session to generate a new payment link."}
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={checkingPending}
                      onClick={() => verifyTiqrStatus({ silent: false })}
                      className="px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition disabled:opacity-60"
                    >
                      {checkingPending ? "Verifying with TiQr..." : "✓ Verify Payment Status Now"}
                    </button>
                    <button
                      type="button"
                      disabled={paymentRunning}
                      onClick={() => handleContinueToTiqr({ forceNew: true })}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-amber-400 dark:border-amber-700 text-amber-950 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition disabled:opacity-60"
                    >
                      ↺ Start Fresh Payment Link ↗
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closePaymentWindow();
                        setActiveSession(null);
                        setGuardSecondsLeft(0);
                        toast("Payment session dismissed.", { icon: "✕" });
                      }}
                      className="px-3 py-2 rounded-lg text-xs font-semibold text-amber-900/80 dark:text-amber-300/80 hover:underline"
                    >
                      Cancel Session
                    </button>
                  </div>
                </div>
              )}

              {/* Primary CTA Button */}
              {alreadyOwned ? (
                <Link
                  href="/registered-tests"
                  className="w-full py-4 px-6 rounded-full text-sm sm:text-base font-extrabold uppercase tracking-wider text-white bg-emerald-600 hover:bg-emerald-700 transition flex items-center justify-center shadow-sm"
                >
                  Already Enrolled · Open My Mock Tests →
                </Link>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={paymentRunning}
                    onClick={() => handleContinueToTiqr({ forceNew: false })}
                    className={`w-full py-4 px-6 rounded-full text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-950 transition flex items-center justify-center gap-2 shadow-md ${
                      paymentRunning
                        ? "bg-amber-400/70 cursor-wait"
                        : "bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:via-orange-400 hover:to-amber-400 text-black"
                    }`}
                  >
                    <span>
                      {paymentRunning
                        ? "CONNECTING TO TIQR EVENTS..."
                        : activeSession && guardSecondsLeft > 0
                        ? `RESUME PAYMENT — ₹${payableAmount} VIA TIQR`
                        : `CONTINUE TO PAYMENT — ₹${payableAmount} VIA TIQR`}
                    </span>
                    <span aria-hidden="true" className="text-base leading-none">
                      ↗
                    </span>
                  </button>

                  {!activeSession && (
                    <div className="flex items-center justify-between gap-2 pt-1 text-xs text-slate-500 dark:text-neutral-400">
                      <span>Already completed payment earlier?</span>
                      <button
                        type="button"
                        disabled={checkingPending}
                        onClick={() => verifyTiqrStatus({ silent: false })}
                        className="font-semibold text-[#0f4c81] dark:text-amber-400 hover:underline disabled:opacity-60"
                      >
                        {checkingPending ? "Checking TiQr..." : "Verify Existing TiQr Payment →"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <p className="text-[11px] text-slate-500 dark:text-neutral-400 text-center leading-relaxed pt-1 border-t border-slate-100 dark:border-neutral-800/80">
                By continuing, you agree to IGTS Dhanak 2027&apos;s{" "}
                <Link
                  href="/terms-of-use"
                  className="text-amber-700 dark:text-amber-400 hover:underline font-medium"
                >
                  Terms &amp; Conditions
                </Link>
                ,{" "}
                <Link
                  href="/privacy-policy"
                  className="text-amber-700 dark:text-amber-400 hover:underline font-medium"
                >
                  Privacy Policy
                </Link>
                , and{" "}
                <Link
                  href="/terms-of-use#refund-policy"
                  className="text-amber-700 dark:text-amber-400 hover:underline font-medium"
                >
                  Refund &amp; Cancellation Policy
                </Link>
                .
              </p>
            </div>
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
          <div className="flex-1 flex items-center justify-center py-20">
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
