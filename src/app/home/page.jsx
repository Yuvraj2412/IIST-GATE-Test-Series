"use client";
import NavbarHome from "@/components/NavbarHome.jsx";
import Footer from "@/components/Footer.jsx";
import Image from "next/image";
import Link from "next/link";
import { Playfair_Display } from "next/font/google";
import { useSelector } from "react-redux";
import tests from "@/data/tests";
import style from "@/components/styles/homeCSS.module.css";

const displaySerif = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["italic"],
  display: "swap",
});

const STREAM_CARD_THEMES = {
  "gate-mock-for-ece-electrical": {
    cardBg:
      "bg-gradient-to-br from-[#ebf3ff] via-[#f4f9ff] to-[#e2eeff] border-[#c8defc] hover:border-[#96c0fa] dark:from-[#0f0f11] dark:via-[#0b0b0d] dark:to-[#08080a] dark:border-neutral-800 dark:hover:border-sky-500/50",
    iconWrap:
      "bg-[#dceaff] text-[#1558b0] border-[#bfd7fc] dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/25",
    topics: "Analog | Digital | Signals | Control | Networks",
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
        <rect x="7" y="7" width="10" height="10" rx="2" />
        <rect x="10" y="10" width="4" height="4" rx="0.75" />
        <path strokeLinecap="round" d="M9 3v4M12 3v4M15 3v4M9 17v4M12 17v4M15 17v4M3 9h4M3 12h4M3 15h4M17 9h4M17 12h4M17 15h4" />
      </svg>
    ),
  },
  "gate-mock-for-aerospace": {
    cardBg:
      "bg-gradient-to-br from-[#efeeff] via-[#f6f5ff] to-[#e6e4ff] border-[#d3d0fb] hover:border-[#afaaf7] dark:from-[#0f0f11] dark:via-[#0b0b0d] dark:to-[#08080a] dark:border-neutral-800 dark:hover:border-indigo-500/50",
    iconWrap:
      "bg-[#e3e0ff] text-[#3949ab] border-[#c8c3fa] dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/25",
    topics: "Flight Mechanics | Propulsion | Aerodynamics & Space Dynamics",
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 3L14.5 19.5l-3.2-6.3L5 10 21 3zM11.3 13.2L21 3"
        />
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.2 16.2l-2.7 2.7M5.5 14l-2 2" />
      </svg>
    ),
  },
  "gate-mock-for-mechanical": {
    cardBg:
      "bg-gradient-to-br from-[#e7faf5] via-[#f1fcf9] to-[#dbf5ee] border-[#bdebe0] hover:border-[#8cdbc9] dark:from-[#0f0f11] dark:via-[#0b0b0d] dark:to-[#08080a] dark:border-neutral-800 dark:hover:border-teal-500/50",
    iconWrap:
      "bg-[#d3f4eb] text-[#0f766e] border-[#b2e8da] dark:bg-teal-500/10 dark:text-teal-400 dark:border-teal-500/25",
    topics: "Thermodynamics | Fluid Mechanics | SOM | Theory of Machines & Manufacturing",
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
        <circle cx="12" cy="12" r="3.2" />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
        />
      </svg>
    ),
  },
};

export default function Home() {
  const { uid } = useSelector((state) => state.auth);

  const steps = [
    {
      num: "1",
      title: "Select Stream & Pack",
      description: "Choose your desired subject stream and pack",
    },
    {
      num: "2",
      title: "Attempt Live Exam",
      description: "Take the CBT within the scheduled window",
    },
    {
      num: "3",
      title: "Analyze Performance",
      description: "Get detailed insights, rank band, and solutions",
    },
  ];

  const calculateDiscountedPrice = (price, rate) => Math.round(price - price * rate);

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
      <NavbarHome />

      <main className="flex-1 w-full">
        {/* Cinematic Aerospace & IIST Campus Hero */}
        <section className={`${style.bgHome} relative overflow-hidden text-white lg:min-h-[485px] flex items-center`}>
          <div className="absolute inset-0 pointer-events-none">
            <Image
              src="/images/hero-space-bg.jpg"
              alt="IIST GATE 2027 Aerospace Launch Banner"
              fill
              priority
              sizes="100vw"
              className="object-cover object-[80%_bottom] sm:object-bottom"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#040c1f]/90 via-[#051128]/55 to-[#051128]/25 sm:from-[#040c1f]/80 sm:via-[#051128]/35 sm:to-transparent lg:via-45%" />
          </div>

          <div className="relative z-10 w-full max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-16 sm:pb-24">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">
              <div className="max-w-xl lg:max-w-2xl space-y-5">
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-slate-200/95">
                  Indian Institute of Space Science &amp; Technology · Dhanak 2027
                </p>

                <h1 className="heroText text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.08]">
                  <span className="block text-white">GATE 2027</span>
                  <span className="block text-[#29b6f6] mt-1">Mock Test Series</span>
                </h1>

                <p className="text-sm sm:text-base lg:text-lg text-slate-100/95 leading-relaxed max-w-xl drop-shadow-sm">
                  Crafted by IIST top rankers and researchers to replicate official GATE difficulty,
                  with in-depth analysis and performance tracking.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                  <Link
                    href="/tests"
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-full font-semibold text-sm sm:text-base text-white bg-gradient-to-r from-[#1565c0] to-[#1e88e5] hover:from-[#11519c] hover:to-[#1674c9] shadow-lg shadow-sky-950/50 transition"
                  >
                    <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M4 2.5v11l9-5.5-9-5.5z" />
                    </svg>
                    <span>Browse Tests</span>
                  </Link>
                  <Link
                    href={uid ? "/registered-tests" : "/sign-up"}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full font-semibold text-sm sm:text-base text-white border border-white/45 bg-[#07152e]/60 hover:bg-white/15 backdrop-blur-sm transition"
                  >
                    <span>{uid ? "Open My Tests" : "Create Candidate Account"}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>

              {/* Refined Editorial Callout in Upper-Right Sky */}
              <div
                className={`${displaySerif.className} hidden lg:flex flex-col items-end pr-1 xl:-mr-2 pt-2 select-none text-right drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)]`}
              >
                <p className="text-[32px] xl:text-[36px] font-semibold italic tracking-tight text-white leading-none whitespace-nowrap">
                  Aim High.
                </p>
                <p className="text-[24px] xl:text-[28px] font-medium italic tracking-tight text-sky-200 leading-tight mt-1.5 whitespace-nowrap">
                  Prepare Better.
                </p>
                <span
                  aria-hidden="true"
                  className="mt-3 h-[2px] w-28 rounded-full bg-gradient-to-r from-transparent via-[#38bdf8]/80 to-[#38bdf8]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Overlapping 4-Metric Pill Strip */}
        <div className="relative z-20 max-w-6xl mx-auto px-4 sm:px-6 -mt-8 sm:-mt-10">
          <div className="bg-gradient-to-r from-[#07152e] via-[#0b2147] to-[#07152e] dark:from-[#0f0f11] dark:via-[#141417] dark:to-[#0f0f11] text-white rounded-2xl lg:rounded-full border border-sky-300/20 dark:border-neutral-800 shadow-[0_14px_34px_rgba(4,12,30,0.22)] dark:shadow-[0_14px_34px_rgba(0,0,0,0.7)] px-4 sm:px-8 py-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-3 sm:gap-x-4 lg:gap-0 lg:divide-x lg:divide-white/15">
              <div className="flex items-center gap-3 lg:justify-center lg:px-4">
                <svg className="w-7 h-7 text-[#38bdf8] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="5" />
                  <circle cx="12" cy="12" r="1.5" fill="currentColor" />
                </svg>
                <div className="leading-tight">
                  <p className="text-xs sm:text-sm font-bold text-white">65 Questions</p>
                  <p className="text-[11px] sm:text-xs text-slate-300">per Test</p>
                </div>
              </div>

              <div className="flex items-center gap-3 lg:justify-center lg:px-4">
                <svg className="w-7 h-7 text-[#38bdf8] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" d="M5 19V13M10 19V9M15 19V6M20 19v-8" />
                </svg>
                <div className="leading-tight">
                  <p className="text-xs sm:text-sm font-bold text-white">100 Marks</p>
                  <p className="text-[11px] sm:text-xs text-slate-300">(180 Min)</p>
                </div>
              </div>

              <div className="flex items-center gap-3 lg:justify-center lg:px-4">
                <svg className="w-7 h-7 text-[#38bdf8] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />
                </svg>
                <div className="leading-tight">
                  <p className="text-xs sm:text-sm font-bold text-white">Detailed Analysis</p>
                  <p className="text-[11px] sm:text-xs text-slate-300">&amp; Performance Reports</p>
                </div>
              </div>

              <div className="flex items-center gap-3 lg:justify-center lg:px-4">
                <svg className="w-7 h-7 text-[#38bdf8] flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
                </svg>
                <div className="leading-tight">
                  <p className="text-xs sm:text-sm font-bold text-white">GATE 2027 Focused</p>
                  <p className="text-[11px] sm:text-xs text-slate-300">Full-Length CBT Mocks</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Select Your GATE 2027 Stream */}
        <section className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="flex items-start gap-3">
              <span className="w-1.5 h-8 rounded-full bg-[#1565c0] mt-0.5 flex-shrink-0" />
              <div>
                <h2 className="text-2xl sm:text-[28px] font-extrabold text-[#0b2545] tracking-tight">
                  Select Your GATE 2027 Stream
                </h2>
                <p className="mt-1 text-sm sm:text-base text-slate-600">
                  Choose from our expertly designed test series for your preparation journey.
                </p>
              </div>
            </div>
            <Link
              href="/tests#schedule"
              className="text-sm font-semibold text-[#1565c0] hover:text-[#0d3c78] hover:underline whitespace-nowrap"
            >
              View Master Exam Schedule →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7">
            {tests.map((test) => {
              const price = calculateDiscountedPrice(test.pricePerPack, test.discountRate);
              const comboPrice = calculateDiscountedPrice(
                test.pricePerPack * 2,
                test.comboDiscountRate
              );
              const theme = STREAM_CARD_THEMES[test.id] || STREAM_CARD_THEMES["gate-mock-for-ece-electrical"];

              return (
                <div
                  key={test.id}
                  className={`relative rounded-2xl border p-6 shadow-sm transition-all flex flex-col justify-between ${theme.cardBg}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`w-14 h-14 rounded-xl border flex items-center justify-center flex-shrink-0 ${theme.iconWrap}`}
                        >
                          {theme.icon}
                        </div>
                        <h3 className="text-lg font-extrabold text-[#0b2545] leading-snug pt-0.5">
                          {test.title}
                        </h3>
                      </div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wide px-2.5 py-1 rounded-full bg-[#bbf7d0] text-[#14532d] flex-shrink-0">
                        {Math.round(test.discountRate * 100)}% OFF
                      </span>
                    </div>

                    <p className="mt-4 text-xs sm:text-[13px] font-medium text-slate-600 leading-relaxed">
                      {theme.topics}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-900/10 dark:border-white/10 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <svg className="w-4 h-4 text-[#1565c0] dark:text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                        </svg>
                        Pack: 3 Tests
                      </span>
                      <span className="text-slate-400 hidden sm:inline">|</span>
                      <span>Combo (6 Tests): ₹{comboPrice}/-</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="text-2xl font-extrabold text-[#0b2545] dark:text-white">₹{price}/-</span>
                        <span className="text-sm font-medium text-slate-400 line-through">
                          ₹{test.pricePerPack}/-
                        </span>
                      </div>

                      <Link
                        href={`/tests/${test.id}`}
                        className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-[#0b2d64] hover:bg-[#081f47] dark:bg-[#1565c0] dark:hover:bg-[#1976d2] shadow-sm transition whitespace-nowrap"
                      >
                        <span>Explore Package</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom Split: How Participation Works + Be a Part of GATE 2027 Banner */}
        <section className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-16 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left: Horizontal Connected 3-Step Flow */}
            <div className="lg:col-span-7 space-y-7">
              <div className="flex items-start gap-3">
                <span className="w-1.5 h-8 rounded-full bg-[#1565c0] mt-0.5 flex-shrink-0" />
                <div>
                  <h2 className="text-2xl sm:text-[26px] font-extrabold text-[#0b2545] tracking-tight">
                    How Participation Works
                  </h2>
                  <p className="mt-1 text-sm sm:text-base text-slate-600">
                    A simple and seamless process to start your GATE preparation.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 relative">
                {steps.map((s, idx) => (
                  <div key={s.num} className="relative flex flex-col items-center sm:items-center text-center">
                    {/* Connecting Arrow Line on Desktop/Tablet */}
                    {idx < steps.length - 1 && (
                      <div
                        aria-hidden="true"
                        className="hidden sm:flex items-center absolute top-4 left-[58%] w-[84%] pointer-events-none"
                      >
                        <div className="h-[1.5px] w-full bg-slate-300" />
                        <svg className="w-3.5 h-3.5 text-slate-400 -ml-1.5 flex-shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 3l5 5-5 5" />
                        </svg>
                      </div>
                    )}

                    <div className="relative z-10 w-8 h-8 rounded-full bg-gradient-to-b from-[#29b6f6] to-[#1565c0] text-white font-bold text-sm flex items-center justify-center shadow-sm">
                      {s.num}
                    </div>
                    <h3 className="mt-3 text-sm sm:text-base font-extrabold text-[#0b2545]">
                      {s.title}
                    </h3>
                    <p className="mt-1 text-xs sm:text-[13px] text-slate-600 leading-relaxed max-w-[200px]">
                      {s.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Be a Part of GATE 2027 Space Card */}
            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#06142e] via-[#0b224c] to-[#081a3b] dark:from-[#0e0e10] dark:via-[#141418] dark:to-[#0c0c0e] border border-sky-300/20 dark:border-neutral-800 p-6 sm:p-7 text-white shadow-lg">
                {/* Subtle Blueprint Rocket Illustration on Right */}
                <svg
                  viewBox="0 0 120 160"
                  fill="none"
                  aria-hidden="true"
                  className="absolute -right-2 -bottom-3 w-28 h-36 text-sky-300/15 pointer-events-none"
                >
                  <path
                    stroke="currentColor"
                    strokeWidth="1.5"
                    d="M60 10 C45 38, 42 75, 42 120 L78 120 C78 75, 75 38, 60 10 Z"
                  />
                  <path stroke="currentColor" strokeWidth="1.5" d="M42 85 L26 125 L42 120 M78 85 L94 125 L78 120" />
                  <circle cx="60" cy="58" r="9" stroke="currentColor" strokeWidth="1.5" />
                  <path stroke="currentColor" strokeWidth="1.5" d="M48 120 L44 146 L60 134 L76 146 L72 120" />
                </svg>

                <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-sky-400/10 border border-sky-300/20 flex items-center justify-center text-[#38bdf8] flex-shrink-0 mt-0.5">
                      <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 19h16M6 16v-4M11 16V9M16 16V6" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 10l6-4 5-2m0 0h-3.5M16 4v3.5" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-sky-200">
                        Be a Part of
                      </p>
                      <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
                        GATE 2027
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 mt-1">
                        Where preparation meets precision.
                      </p>
                    </div>
                  </div>

                  <Link
                    href="/faqs"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-white dark:bg-white hover:bg-slate-100 dark:hover:bg-slate-100 text-[#0b2545] dark:text-[#0b2545] font-bold text-xs sm:text-sm shadow-sm transition whitespace-nowrap self-start sm:self-end"
                  >
                    <span>View FAQs</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
