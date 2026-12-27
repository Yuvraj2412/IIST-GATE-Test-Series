"use client";
import NavbarTestPage from "@/components/NavbarTestPage.jsx";
import PortalSubNav from "@/components/PortalSubNav";
import Footer from "@/components/Footer";
import { useAuthState } from "@/libs/supabase/authClient";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  fetchCurrentUserDeduped,
  setUserDetailsPayload,
} from "@/libs/features/auth/authSlice";
import Loader from "@/components/Loader";
import Link from "next/link";
import Image from "next/image";
import tests from "@/data/tests";

const TITLE_TO_DOMAIN = {
  "Aerospace Engineering": "Aerospace",
  "Electronics and Communication Engineering": "ECE",
  "Mechanical Engineering": "Mechanical",
};

const TEST_KEY_TO_ID = {
  test1: "Test 1",
  test2: "Test 2",
  test3: "Test 3",
  test4: "Test 1",
  test5: "Test 2",
  test6: "Test 3",
};

function resolveAttemptCoordinates(title, pack, testKey) {
  const domainId = TITLE_TO_DOMAIN[title] || title;
  const testId = TEST_KEY_TO_ID[testKey] || testKey;
  let packId = pack;
  if (pack === "Pack 1 + Pack 2 (Both)") {
    packId = ["test4", "test5", "test6"].includes(testKey) ? "Pack 2" : "Pack 1";
  }
  return { domainId, packId, testId };
}

export default function RegisteredTests() {
  const dispatch = useDispatch();
  const cachedUser = useSelector((state) => state.auth.userDetails?.user || null);
  const [userDetails, setUserDetails] = useState(cachedUser);
  const router = useRouter();
  const [user, authLoading] = useAuthState();

  useEffect(() => {
    if (cachedUser && !userDetails) {
      setUserDetails(cachedUser);
    }
  }, [cachedUser, userDetails]);

  const getUser = useCallback(
    async (id) => {
      try {
        const resjson = await fetchCurrentUserDeduped({ uid: id });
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
    if (user) {
      getUser(user.uid);
    } else if (!authLoading) {
      router.push("/sign-in");
    }
  }, [user, authLoading, router, getUser]);

  const findAttemptForTest = (registeredTestId, title, pack, testKey) => {
    const attempts = userDetails?.testAttempts || [];
    if (attempts.length === 0) return null;
    const { domainId, packId, testId } = resolveAttemptCoordinates(title, pack, testKey);
    return (
      attempts.find(
        (a) =>
          (a.registeredTestId === registeredTestId || !a.registeredTestId) &&
          a.domainId === domainId &&
          a.packId === packId &&
          a.testId === testId
      ) || null
    );
  };

  const renderTestDetails = () => {
    if (!userDetails.registeredTests || userDetails.registeredTests.length === 0) {
      return (
        <div className="text-center py-14 bg-slate-50 rounded-xl border border-slate-200 mt-4">
          <p className="text-base font-bold text-slate-800">
            No registered test packs found yet
          </p>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            Enroll in any GATE 2027 stream package to unlock your mock test schedule.
          </p>
          <Link
            href="/tests"
            className="inline-block px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#0f4c81] hover:bg-[#0a3963] transition"
          >
            Explore Mock Tests
          </Link>
        </div>
      );
    }

    return userDetails.registeredTests.map((registeredTest) => {
      const [title, pack] = (registeredTest.test || "").split(", ");
      const testData = tests.find((test) => test.title === title);
      if (!testData) return null;

      const packKey = (pack || "")
        .toLowerCase()
        .replace(/\s+/g, "")
        .replace(/[^a-z0-9]/g, "");

      const schedule = testData.testSchedule[packKey];

      if (!schedule) {
        return (
          <div
            key={registeredTest._id}
            className="bg-slate-50 rounded-xl border border-slate-200 p-5 mt-4"
          >
            <h2 className="text-base font-bold text-slate-900">GATE Mock for {title}</h2>
            <p className="text-sm text-rose-600 mt-1">No schedule found for pack {pack}.</p>
          </div>
        );
      }

      return (
        <div key={registeredTest._id} className="pt-6 border-b border-slate-200 pb-8 last:border-none">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">GATE Mock for {title}</h2>
              <span className="inline-block mt-1 text-xs font-semibold text-[#0f4c81] bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-md">
                {pack}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {Object.entries(schedule).map(([testKey, date]) => {
              const attempt = findAttemptForTest(registeredTest._id, title, pack, testKey);
              const isCompleted =
                attempt && (attempt.status === "completed" || attempt.status === "evaluated");
              const isInProgress = attempt && attempt.status === "attempting";

              return (
                <div
                  key={testKey}
                  className="bg-white hover:bg-slate-50/70 dark:hover:bg-neutral-800 rounded-xl p-4 sm:p-5 border border-slate-200 hover:border-slate-400 dark:hover:border-neutral-600 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <Image
                      src="/images/assignTestIcons.svg"
                      alt="Test Icon"
                      width={40}
                      height={40}
                      className="w-10 h-10 object-contain hidden sm:block flex-shrink-0"
                    />
                    <div className="space-y-1.5">
                      <h3 className="text-base font-bold text-slate-900">
                        {title} —{" "}
                        {testKey
                          .replace(/(\d+)/, " $1")
                          .replace(/^\w/, (c) => c.toUpperCase())}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600 tabular-nums">
                        <span className="font-semibold text-slate-800">{date}</span>
                        <span className="flex items-center gap-1.5">
                          <Image src="/images/clockIcon.svg" alt="" width={16} height={16} className="w-4 h-4" />
                          180 MIN
                        </span>
                        <span>Attempt Anytime (24×7)</span>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                          Online CBT
                        </span>
                        {isCompleted && (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-700">
                            ✓ Attempted
                          </span>
                        )}
                        {isInProgress && (
                          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-700">
                            In Progress
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isCompleted ? (
                    <Link
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition flex-shrink-0"
                      href={`/dashboard/results/analysis/${attempt._id}?domain=${encodeURIComponent(
                        attempt.domainId
                      )}&pack=${encodeURIComponent(attempt.packId)}&test=${encodeURIComponent(
                        attempt.testId
                      )}`}
                    >
                      Attempted · View Report
                    </Link>
                  ) : (
                    <Link
                      className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#0f4c81] hover:bg-[#0a3963] transition flex-shrink-0"
                      href={`/registered-tests/attempt/${registeredTest._id}?domain=${encodeURIComponent(
                        title
                      )}&pack=${encodeURIComponent(pack)}&test=${encodeURIComponent(testKey)}`}
                    >
                      {isInProgress ? "Resume Test" : "Open Test Details"}
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      );
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] topSection">
      <NavbarTestPage />
      <PortalSubNav />

      <main className="flex-1 max-w-screen-xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden min-h-[420px]">
          <div className="cosmicHeader px-6 sm:px-8 py-5 text-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                IGTS · GATE 2027 Schedule
              </p>
              <h1 className="text-xl sm:text-2xl font-bold mt-0.5">Your Mock Tests</h1>
            </div>
            <Link
              href="/dashboard"
              className="text-xs font-semibold px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 transition"
            >
              ← Back to Dashboard
            </Link>
          </div>
          <div className="p-6 sm:p-8">
            {userDetails ? (
              renderTestDetails()
            ) : (
              <div className="space-y-4 pt-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="rounded-xl p-5 border border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-2.5 flex-1">
                      <div className="h-5 w-64 max-w-full rounded bg-slate-200/80 animate-pulse" />
                      <div className="h-4 w-80 max-w-full rounded bg-slate-200/70 animate-pulse" />
                    </div>
                    <div className="h-9 w-36 rounded-lg bg-slate-200/80 animate-pulse flex-shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
