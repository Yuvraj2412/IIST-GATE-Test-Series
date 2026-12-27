"use client"
import { useRouter } from "next/navigation";
import React from "react";
import Link from "next/link";
import { useState, useEffect, useCallback, useMemo } from "react";
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import style from "@/components/styles/attemptTest.module.css";
import NavbarLite from "@/components/NavbarLite";
import Footer from "@/components/Footer";
import Loader from "@/components/Loader";
import tests from "@/data/tests";
import { parseTestWindow } from "@/utils/dateParser";
import toast from "react-hot-toast";
import { useAuthState } from "@/libs/supabase/authClient";

export default function AttemptTestLayout({ params }) {

    const [user, authLoading] = useAuthState();

    const pageParams = React.use(params);
    const RegisteredTestId = pageParams.id;
    const searchParams = useSearchParams();
    const testPack = searchParams.get('pack');
    const testNumber = searchParams.get('test');
    const domain = searchParams.get('domain');
    const [timeRemaining, setTimeRemaining] = useState("");
    const [testLive, setTestLive] = useState(false);
    const [testDate, setTestDate] = useState();
    const [attempting, setAttempting] = useState(false);
    const router = useRouter();
    const [isTestAttemptEnded, setIsTestAttemptEnded] = useState(false);


    const [verified, setVerified] = useState(false);
    const [verifying, setVerifying] = useState(true);
    const [isAdminPreview, setIsAdminPreview] = useState(false);
    const [isSandboxUnlocked, setIsSandboxUnlocked] = useState(false);

    const checkRegisteredTestId = useCallback(async () => {
        setVerifying(true);
        try {
            const response = await fetch(`/api/verifyRegisteredTestId`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ RegisteredTestId: pageParams.id }),
            });
            const result = await response.json();
            if (response.ok && result.valid) {
                setVerified(true);
                setIsAdminPreview(Boolean(result.isAdminPreview));
                setIsSandboxUnlocked(Boolean(result.isSandboxUnlocked));
            } else {
                setVerified(false);
            }
        } catch {
            setVerified(false);
        } finally {
            setVerifying(false);
        }
    }, [pageParams.id]);

    useEffect(() => {
        if (user) {
            checkRegisteredTestId();
        } else if (!authLoading) {
            router.push("/sign-in");
        }
    }, [user, authLoading, router, checkRegisteredTestId]);

    // Normalize the `testPack` string to match the keys in `testSchedule`
    const normalizePackName = (pack) => {
        switch (pack) {
            case "Pack 1":
                return "pack1";
            case "Pack 2":
                return "pack2";
            case "Pack 1 + Pack 2 (Both)":
                return "pack1pack2both";
            default:
                return null;
        }
    };

    // Normalize the `testNumber` string to match the keys in `testSchedule`
    const normalizeTestName = (testName) => {
        if (!testName || typeof testName !== 'string') return null; // Handle invalid input

        // Extract the number from the string and capitalize the first letter
        const match = testName.match(/^test(\d+)$/i);
        return match ? `Test ${match[1]}` : testName;
    };

    // Compute test details synchronously from static schedule metadata
    const testDetails = useMemo(() => {
        const normalizedPack = normalizePackName(testPack);
        const domainTest = tests.find((test) => test.title === domain);
        if (domainTest && normalizedPack && domainTest.testSchedule[normalizedPack]) {
            return {
                title: domainTest.title,
                date: domainTest.testSchedule[normalizedPack][testNumber],
            };
        }
        return null;
    }, [domain, testPack, testNumber]);

    useEffect(() => {
        setTestDate(testDetails?.date);
    }, [testDetails]);

    useEffect(() => {
        const calculateTimeRemaining = () => {
            if (testDate) {
                const parsedWindow = parseTestWindow(testDate);
                if (!parsedWindow) return;
                const { start: testDateTime, end: testEndDateTime } = parsedWindow;
                const now = new Date();

                if (now >= testDateTime && now <= testEndDateTime) {
                    // Test is live
                    setTestLive(true);
                    setIsTestAttemptEnded(false);
                    const timeDiff = testEndDateTime - now;

                    const hours = String(Math.floor((timeDiff / (1000 * 60 * 60)) % 24)).padStart(2, '0');
                    const minutes = String(Math.floor((timeDiff / (1000 * 60)) % 60)).padStart(2, '0');
                    const seconds = String(Math.floor((timeDiff / 1000) % 60)).padStart(2, '0');

                    setTimeRemaining(`${hours} : ${minutes} : ${seconds} Hrs`);
                } else if (now > testEndDateTime) {
                    // Test has ended
                    setTestLive(false);
                    setIsTestAttemptEnded(true);
                    setTimeRemaining("");
                } else {
                    // Test has not started yet
                    setTestLive(false);
                    setIsTestAttemptEnded(false);
                    const timeDiff = testDateTime - now;

                    const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
                    const hours = String(Math.floor((timeDiff / (1000 * 60 * 60)) % 24)).padStart(2, '0');
                    const minutes = String(Math.floor((timeDiff / (1000 * 60)) % 60)).padStart(2, '0');
                    const seconds = String(Math.floor((timeDiff / 1000) % 60)).padStart(2, '0');

                    setTimeRemaining(`${days > 0 ? `${days} days, ` : ""}${hours} : ${minutes} : ${seconds} Hrs`);
                }
            }
        };

        calculateTimeRemaining();
        const timer = setInterval(calculateTimeRemaining, 1000);

        return () => clearInterval(timer); // Cleanup on component unmount
    }, [testDate]);





    return (
        <div>
            <NavbarLite />
            <section className={`${style.topSection} w-full text-white pt-2 pb-4`}>
                <div
                    className={`sm:max-w-xl md:max-w-4xl lg:max-w-5xl xl:max-w-7xl md:px-0 px-3 md:px-8 lg:px-5 mx-auto pt-10 pb-5`}
                >
                    {testDetails ? (
                        <div className="flex flex-col md:flex-row justify-between items-start gap-6 md:gap-10">
                            <div className="flex-col flex justify-center gap-2 w-full md:w-2/3">
                                <h2 className="text-2xl md:text-4xl font-normal tracking-wide mb-3">
                                    GATE Mock - {testDetails.title}
                                </h2>
                                <div className="flex flex-wrap gap-3 items-center text-slate-200">
                                    <p className="text-sm bg-white/10 text-white px-3 py-1 rounded-md font-medium border border-white/20">
                                        <span>{testPack}</span>
                                    </p>

                                    <p className="text-sm md:text-base flex gap-2 items-center">
                                        <span className="text-slate-400">•</span>
                                        {normalizeTestName(testNumber)}
                                    </p>

                                    <p className="text-sm md:text-base font-medium flex gap-2 items-center">
                                        <span className="text-slate-400">•</span>
                                        {testDetails.date}
                                    </p>

                                    <p className="font-normal text-sm md:text-base flex items-center gap-2">
                                        <span className="text-slate-400">•</span>
                                        <svg xmlns="http://www.w3.org/2000/svg" height="18px" viewBox="0 -960 960 960" width="18px" fill="#e2e8f0">
                                            <path d="m612-292 56-56-148-148v-184h-80v216l172 172ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-400Zm0 320q133 0 226.5-93.5T800-480q0-133-93.5-226.5T480-800q-133 0-226.5 93.5T160-480q0 133 93.5 226.5T480-160Z" />
                                        </svg>
                                        180 MIN
                                    </p>

                                    <p className="text-sm md:text-base font-medium flex gap-2 items-center">
                                        <span className="text-slate-400">•</span>
                                        Attempt Anytime (24×7)
                                    </p>
                                </div>

                                <div className="mt-4">
                                    <p className="flex gap-2 items-center text-sm md:text-base">
                                        Test Mode:
                                        <span className="rounded-md text-xs md:text-sm text-emerald-300 border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-0.5">
                                            Online CBT
                                        </span>
                                    </p>
                                </div>
                                <div className="w-full mt-4 text-sm md:text-base text-slate-300">
                                    <p>
                                        Note: Please read all the instructions carefully before attempting the test. Ensure you are in a distraction-free environment before you begin, as timing and accuracy are key.
                                    </p>
                                </div>
                                <div className="border border-white/15 bg-white/5 text-sm md:text-base mt-2 text-slate-200 px-4 py-2.5 rounded-lg">
                                    <p>
                                        You may attempt this test at any time once unlocked. Your 180-minute exam timer starts only when you press &#34;Start Now&#34;.
                                    </p>
                                </div>
                            </div>
                            <div className="w-full md:w-1/3 hidden md:flex justify-center md:justify-end">
                                <Image
                                    priority
                                    className="w-2/3 md:w-3/4 h-auto object-contain"
                                    src="/images/test-details-bg.svg"
                                    alt="Test Details Background"
                                    width={320}
                                    height={260}
                                />
                            </div>
                        </div>
                    ) : (
                        <p className="text-center text-lg">Invalid test details provided.</p>
                    )}
                </div>
            </section>
            <section className={`mb-32`}>
                <div className="sm:max-w-xl md:max-w-4xl lg:max-w-5xl xl:max-w-7xl md:px-0 px-3 md:px-8 lg:px-5 mx-auto pt-10 pb-5">
                    <h1 className="text-3xl font-bold">Questions</h1>
                    <p className="text-lg mt-4">
                        The total number of questions in this test is <span className="font-semibold">65</span>.
                    </p>
                    <p className="text-lg mt-2">
                        Out of these, <span className="font-semibold">10</span> questions will be from <span className="font-semibold">Aptitude</span>, and <span className="font-semibold">55</span> questions will be from the <span className="font-semibold">Subject</span>.
                    </p>

                    <div className="mt-6">
                        <h2 className="text-2xl font-semibold mb-4">Marking Scheme</h2>
                        <ul className="space-y-3">
                            <li className="text-lg">
                                <span className="font-semibold">Aptitude:</span> 5 Questions with <span className="text-green-600 font-semibold">+1</span> for each correct & <span className="text-red-600 font-semibold">-1/3</span> for each incorrect.
                            </li>
                            <li className="text-lg">
                                <span className="font-semibold">Aptitude:</span> 5 Questions with <span className="text-green-600 font-semibold">+2</span> for each correct & <span className="text-red-600 font-semibold">-2/3</span> for each incorrect.
                            </li>
                            <li className="text-lg">
                                <span className="font-semibold">Subject:</span> 25 Questions with <span className="text-green-600 font-semibold">+1</span> for each correct & <span className="text-red-600 font-semibold">-1/3</span> for each incorrect.
                            </li>
                            <li className="text-lg">
                                <span className="font-semibold">Subject:</span> 30 Questions with <span className="text-green-600 font-semibold">+2</span> for each correct & <span className="text-red-600 font-semibold">-2/3</span> for each incorrect.
                            </li>
                        </ul>
                    </div>

                    <div className="mt-6">
                        <p className="text-lg font-medium">
                            <span className="font-bold">Note:</span> No negative marks for <span className="font-semibold">MSQ</span> & <span className="font-semibold">Numerical Type Questions</span>.
                        </p>
                    </div>
                </div>
            </section>
            <div className="relative">
                {/* Floating horizontal bar */}
                <div className="fixed bottom-0 left-0 w-full bg-white dark:bg-[#0c0c0e] shadow-xl border-t border-neutral-200 dark:border-neutral-800">
                    <div className="sm:max-w-xl md:max-w-4xl lg:max-w-5xl xl:max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-3 p-4">
                        <div className="text-xl font-medium text-gray-700 dark:text-neutral-200">
                            <div className="flex flex-col gap-0.5">
                                <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-base sm:text-lg">
                                    {verifying || authLoading
                                        ? "Verifying Test Enrollment..."
                                        : verified
                                        ? "Test Available Anytime"
                                        : "Enrollment Could Not Be Verified"}
                                </span>
                                <span className="text-gray-600 dark:text-neutral-400 text-xs sm:text-sm">
                                    {verifying || authLoading || verified
                                        ? "Begin whenever you are ready · 180-minute CBT timer starts on launch"
                                        : "Please open this test from your Registered Mock Tests page."}
                                </span>
                            </div>
                        </div>

                        {verifying || authLoading ? (
                            <button
                                type="button"
                                disabled
                                className="bg-slate-400 dark:bg-neutral-700 text-white text-base sm:text-lg font-medium px-6 py-2 md:px-6 md:py-3 rounded-md cursor-wait"
                            >
                                Verifying...
                            </button>
                        ) : verified ? (
                            <button
                                onClick={() => {
                                    setAttempting(true);
                                    router.push(
                                        `/registered-tests/attempt-live/${RegisteredTestId}?domain=${encodeURIComponent(domain)}&pack=${encodeURIComponent(testPack)}&test=${encodeURIComponent(testNumber)}`
                                    );
                                }}
                                className="bg-blue-600 hover:bg-blue-700 text-white text-lg font-medium px-6 py-2 md:px-6 md:py-3 rounded-md transition"
                            >
                                Attempt Test
                            </button>
                        ) : (
                            <Link
                                href="/registered-tests"
                                className="bg-[#0f4c81] hover:bg-[#0a3963] text-white text-sm sm:text-base font-semibold px-5 py-2.5 rounded-md transition"
                            >
                                Back to My Tests
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
