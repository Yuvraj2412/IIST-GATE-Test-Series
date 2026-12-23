"use client";
import NavbarLite from "@/components/NavbarLite.jsx";
import Navbar from "@/components/Navbar.jsx";
import Footer from "@/components/Footer.jsx";
import Loader from "@/components/Loader";
import Link from "next/link";
import Image from "next/image";
import React, { Suspense, useState, useEffect, useCallback, useMemo, useRef } from "react";
import tests from "@/data/tests";
import {
  TIQR_SHORT_URL,
  getTiqrCheckoutUrl,
  getTiqrTicketForPack,
} from "@/data/tiqr";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { useAuthState } from "@/libs/supabase/authClient";
import confetti from "canvas-confetti";

function EnrollContent() {
  const [userDetails, setUserDetails] = useState(null);
  const [user, authLoading] = useAuthState();
  const searchParams = useSearchParams();
  const testPack = searchParams.get("pack");

  const pageParams = useParams();
  const pageType = typeof pageParams?.id === "string" ? pageParams.id : "";
  const [testDetails, setTestDetails] = useState(null);
  const [loadingPage, setLoadingPage] = useState(true);

  const router = useRouter();
  const [paymentRunning, setPaymentRunning] = useState(false);
  const [checkingPending, setCheckingPending] = useState(false);
  const [submittingClaim, setSubmittingClaim] = useState(false);
  const [tiqrReference, setTiqrReference] = useState("");
  const [activeClaim, setActiveClaim] = useState(null);
  const [isRegistrationSuccess, setIsRegistrationSuccess] = useState(false);
  const autoCheckedKeyRef = useRef("");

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
    setIsRegistrationSuccess(true);
    confetti({
      particleCount: 110,
      spread: 75,
      origin: { x: 0.5, y: 0.5 },
      colors: ["#d99b26", "#0f4c81", "#10b981"],
    });
  }, []);

  const loadClaimStatus = useCallback(
    async ({ silent = false } = {}) => {
      if (!targetTestString || !userDetails) return;
      if (!silent) setCheckingPending(true);
      try {
        const [claimRes, recRes] = await Promise.all([
          fetch(`/api/payments/tiqr/claim?test=${encodeURIComponent(targetTestString)}`, {
            cache: "no-store",
          }),
          fetch("/api/payments/reconcile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ test: targetTestString }),
          }),
        ]);

        const claimData = await claimRes.json().catch(() => ({}));
        const recData = await recRes.json().catch(() => ({}));

        if (claimData?.enrolled || recData?.recovered) {
          toast.success("TiQr Events enrollment verified and unlocked!");
          if (user?.uid) await getUser(user.uid);
          triggerSuccessState();
          return;
        }

        if (claimData?.claim) {
          setActiveClaim(claimData.claim);
          if (claimData.claim.paymentId && !tiqrReference) {
            setTiqrReference(claimData.claim.paymentId);
          }
        }

        if (!silent) {
          toast(
            recData?.message ||
              "No activated enrollment found yet. Submit your TiQr Booking / Ticket ID below after paying.",
            { icon: "ℹ️" }
          );
        }
      } catch {
        if (!silent) {
          toast.error("Unable to verify enrollment status right now.");
        }
      } finally {
        if (!silent) setCheckingPending(false);
      }
    },
    [targetTestString, userDetails, getUser, user, triggerSuccessState, tiqrReference]
  );

  useEffect(() => {
    if (!userDetails || !targetTestString || alreadyOwned || isRegistrationSuccess) return;
    const key = `${userDetails._id || userDetails.id || ""}:${targetTestString}`;
    if (autoCheckedKeyRef.current === key) return;
    autoCheckedKeyRef.current = key;
    loadClaimStatus({ silent: true });
  }, [userDetails, targetTestString, alreadyOwned, isRegistrationSuccess, loadClaimStatus]);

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

  const directTiqrUrl = getTiqrCheckoutUrl(formattedPack);
  const tiqrTicketInfo = getTiqrTicketForPack(formattedPack);

  const handleTiqrCheckout = async () => {
    if (paymentRunning || !testDetails || !isValidPack || !userDetails || alreadyOwned) return;

    setPaymentRunning(true);
    // Open tab synchronously inside user gesture so mobile/desktop browsers never block it
    const checkoutTab = window.open(directTiqrUrl, "_blank", "noopener,noreferrer");

    try {
      const response = await fetch("/api/payments/tiqr/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ test: targetTestString }),
      });
      const data = await response.json().catch(() => ({}));

      if (data?.alreadyCompleted) {
        if (checkoutTab && !checkoutTab.closed) checkoutTab.close();
        toast.success(data.message || "Enrollment already active!");
        if (user?.uid) await getUser(user.uid);
        triggerSuccessState();
        return;
      }

      toast.success(
        "Opened TiQr Events checkout! Complete payment there, then paste your Booking / Ticket ID below."
      );
      await loadClaimStatus({ silent: true });
    } catch {
      // Tab is already open on TiQr Events even if tracking ping failed
    } finally {
      setPaymentRunning(false);
    }
  };

  const handleSubmitClaim = async (e) => {
    e?.preventDefault();
    const cleanRef = tiqrReference.trim();
    if (!cleanRef || cleanRef.length < 4) {
      toast.error("Please enter your TiQr Booking / Ticket ID or UPI UTR reference.");
      return;
    }

    setSubmittingClaim(true);
    const toastId = toast.loading("Submitting your TiQr booking reference...");
    try {
      const res = await fetch("/api/payments/tiqr/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          test: targetTestString,
          tiqrReference: cleanRef,
          payerEmail: userDetails?.email,
        }),
      });
      const data = await res.json();
      toast.dismiss(toastId);

      if (!res.ok) {
        toast.error(data?.message || "Could not submit booking reference.");
        return;
      }

      if (data.alreadyCompleted) {
        toast.success(data.message || "Your enrollment is active!");
        if (user?.uid) await getUser(user.uid);
        triggerSuccessState();
        return;
      }

      setActiveClaim(data.claim);
      toast.success("TiQr booking reference submitted for verification!");
    } catch {
      toast.dismiss(toastId);
      toast.error("Failed to submit booking reference. Please try again.");
    } finally {
      setSubmittingClaim(false);
    }
  };

  if (loadingPage || (!userDetails && !authLoading)) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f8fafc]">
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
      <div className="min-h-screen flex flex-col bg-[#f8fafc]">
        <NavbarLite />
        <div className="flex-1 flex flex-col items-center justify-center px-4 text-center py-20">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Invalid Package Selected</h1>
          <p className="text-slate-600 mt-2 text-sm">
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
      <div className="min-h-screen flex flex-col bg-[#f8fafc]">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="flex flex-col items-center px-8 sm:px-10 py-10 rounded-xl shadow-sm border border-emerald-200 bg-white max-w-xl w-full text-center">
            <Image
              src="/images/successTick.svg"
              width={64}
              height={64}
              alt="Success"
              className="mb-4"
            />
            <h1 className="text-2xl font-bold text-emerald-700 mb-2">
              Registration Confirmed
            </h1>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              You are enrolled in{" "}
              <strong>
                {testDetails.title} ({formattedPack})
              </strong>{" "}
              for GATE 2027. Your mock exams are unlocked in My Mock Tests.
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
  const isPendingVerification = activeClaim?.status === "verification_pending";

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
      <NavbarLite />

      <main className="flex-1 max-w-screen-xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8 pb-5 border-b border-slate-200">
          <div className="text-xs sm:text-sm flex flex-wrap items-center gap-2 text-slate-500 mb-2">
            <Link href="/" className="hover:text-slate-900">
              Home
            </Link>
            <span>/</span>
            <Link href="/tests" className="hover:text-slate-900">
              Mock Tests
            </Link>
            <span>/</span>
            <Link href={`/tests/${testDetails.id}`} className="hover:text-slate-900">
              {testDetails.shortName}
            </Link>
            <span>/</span>
            <span className="text-slate-900 font-medium">TiQr Events Checkout</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Confirm Your Enrollment
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* 1. Candidate Details */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  1. Candidate Details
                </h2>
                <Link
                  href="/dashboard"
                  className="text-xs font-semibold text-[#0f4c81] hover:underline"
                >
                  Update Profile
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
                <p>
                  <span className="text-slate-500">Name:</span>{" "}
                  <strong className="text-slate-900">{userDetails?.name}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Email:</span>{" "}
                  <strong className="text-slate-900">{userDetails?.email}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Mobile:</span>{" "}
                  <strong className="text-slate-900">+91 {userDetails?.mobile}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Branch:</span>{" "}
                  <strong className="text-slate-900">{userDetails?.branch}</strong>
                </p>
                <p className="sm:col-span-2">
                  <span className="text-slate-500">College:</span>{" "}
                  <strong className="text-slate-900">{userDetails?.college}</strong>
                </p>
              </div>

              <div className="rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/60 px-4 py-3 text-xs text-sky-900 dark:text-sky-200 leading-relaxed">
                <strong>Important:</strong> Enter your exact IGTS email{" "}
                <strong className="underline">{userDetails?.email}</strong> when booking your ticket
                on <strong>TiQr Events</strong> so your mock tests link automatically to this
                account.
              </div>
            </div>

            {/* 2. Selected Package */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  2. Selected Package &amp; TiQr Ticket
                </h2>
                <Link
                  href={`/tests/${testDetails.id}`}
                  className="text-xs font-semibold text-[#0f4c81] hover:underline"
                >
                  Change Pack
                </Link>
              </div>
              <div className="space-y-2 text-sm text-slate-700">
                <p className="text-base font-bold text-[#0f4c81]">
                  GATE 2027 Mock Test Series — {testDetails.title}
                </p>
                <p>
                  <span className="text-slate-500">IGTS Package:</span>{" "}
                  <strong className="text-slate-900">{formattedPack}</strong>
                </p>
                <p>
                  <span className="text-slate-500">TiQr Events Ticket:</span>{" "}
                  <strong className="text-slate-900">
                    {tiqrTicketInfo?.name || formattedPack} (₹{payableAmount})
                  </strong>
                </p>
                <p className="text-slate-600">
                  Includes {testPack === "Both Packs" ? "6" : "3"} full-length GATE 2027 CBT mock
                  tests with 24×7 anytime access and worked solutions.
                </p>
              </div>
            </div>

            {/* 3. Submit TiQr Booking / Ticket ID after Payment */}
            {!alreadyOwned && (
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                      3. Verify Your TiQr Events Ticket
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      After completing payment on TiQr Events, paste your Ticket / Booking ID (or UPI
                      UTR) below to link and activate your pack.
                    </p>
                  </div>
                  {isPendingVerification && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                      Verification in Progress
                    </span>
                  )}
                </div>

                {isPendingVerification && (
                  <div className="rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs sm:text-sm text-amber-900 dark:text-amber-200 space-y-1.5">
                    <p className="font-semibold">
                      Reference Submitted:{" "}
                      <code className="font-mono font-bold">{activeClaim.paymentId}</code>
                    </p>
                    <p className="text-xs leading-relaxed">
                      Our Dhanak 2027 team has been notified and will activate{" "}
                      <strong>
                        {testDetails.shortName} · {formattedPack}
                      </strong>{" "}
                      shortly (you will also receive a confirmation email at{" "}
                      <strong>{userDetails?.email}</strong>). Click{" "}
                      <strong>Check Activation Status</strong> below anytime to refresh.
                    </p>
                  </div>
                )}

                <form onSubmit={handleSubmitClaim} className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={tiqrReference}
                    onChange={(e) => setTiqrReference(e.target.value)}
                    placeholder="Enter TiQr Ticket / Booking ID or 12-digit UPI UTR"
                    className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-[#141417] text-sm text-slate-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#0f4c81]"
                  />
                  <button
                    type="submit"
                    disabled={submittingClaim}
                    className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#0f4c81] hover:bg-[#0a3963] transition whitespace-nowrap disabled:opacity-60"
                  >
                    {submittingClaim
                      ? "Submitting..."
                      : isPendingVerification
                      ? "Update Reference"
                      : "Submit Ticket ID"}
                  </button>
                </form>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 text-xs text-slate-600">
                  <span>
                    Already paid on TiQr Events? Refresh to check if your pack is unlocked:
                  </span>
                  <button
                    type="button"
                    disabled={checkingPending}
                    onClick={() => loadClaimStatus({ silent: false })}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-900 hover:bg-slate-100 dark:hover:bg-neutral-800 text-slate-800 dark:text-neutral-100 font-semibold whitespace-nowrap transition disabled:opacity-60"
                  >
                    {checkingPending ? "Checking..." : "Check Activation Status"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Payment Summary */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 space-y-5">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 pb-3 border-b border-slate-100">
                  Payment Summary
                </h2>

                <div className="space-y-2.5 text-sm tabular-nums">
                  <div className="flex justify-between text-slate-600">
                    <span>Test Series Fee</span>
                    <span>₹{totalAmount()}.00</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Launch Discount ({appliedDiscountPercent}% Off)</span>
                    <span>- ₹{discountedAmount()}.00</span>
                  </div>
                </div>

                <hr className="border-slate-200" />

                <div className="space-y-1">
                  <div className="flex items-baseline justify-between tabular-nums">
                    <span className="text-sm font-bold text-slate-900">Ticket Fee</span>
                    <span className="text-2xl font-bold text-slate-900">
                      ₹{payableAmount}.00
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    + Standard TiQr Events convenience fee &amp; GST at checkout
                  </p>
                </div>

                {alreadyOwned ? (
                  <Link
                    href="/registered-tests"
                    className="w-full py-3 px-4 rounded-lg text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 transition flex items-center justify-center"
                  >
                    Already Enrolled · Go to My Mock Tests
                  </Link>
                ) : (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      disabled={paymentRunning}
                      onClick={handleTiqrCheckout}
                      className={`w-full py-3 px-4 rounded-lg text-sm font-semibold text-white transition flex items-center justify-center gap-2 ${
                        paymentRunning
                          ? "bg-[#0f4c81]/70 cursor-wait"
                          : "bg-[#0f4c81] hover:bg-[#0a3963]"
                      }`}
                    >
                      <span>
                        {paymentRunning
                          ? "Opening TiQr Events..."
                          : `Pay ₹${payableAmount} on TiQr Events`}
                      </span>
                      <span aria-hidden="true">↗</span>
                    </button>

                    <a
                      href={TIQR_SHORT_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-neutral-700 hover:bg-slate-50 dark:hover:bg-neutral-800 text-center text-xs font-semibold text-slate-700 dark:text-neutral-200 transition"
                    >
                      View All Tickets on TiQr Events ↗
                    </a>
                  </div>
                )}

                <p className="text-[11px] text-slate-500 text-center leading-relaxed">
                  By enrolling, you agree to our{" "}
                  <Link href="/terms-of-use" className="text-[#0f4c81] hover:underline font-medium">
                    Terms &amp; Conditions
                  </Link>
                  ,{" "}
                  <Link
                    href="/terms-of-use#refund-policy"
                    className="text-[#0f4c81] hover:underline font-medium"
                  >
                    Refund &amp; Cancellation Policy
                  </Link>
                  , and{" "}
                  <Link
                    href="/privacy-policy"
                    className="text-[#0f4c81] hover:underline font-medium"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              </div>
              <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 text-center text-xs font-medium text-slate-600">
                256-bit SSL Encrypted Checkout · Payments by TiQr Events
              </div>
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
        <div className="min-h-screen flex flex-col bg-[#f8fafc]">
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
