import Link from "next/link";
import Image from "next/image";
import React from "react";
import { Cinzel } from "next/font/google";
import BrandLogo from "./BrandLogo";
import tests from "@/data/tests";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const Footer = () => {
  return (
    <footer className="relative bg-gradient-to-b from-[#07132c] via-[#050e21] to-[#040917] text-slate-300 border-t border-slate-800/90 overflow-hidden">
      <div className="relative z-10 max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 pt-11 pb-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Brand Column */}
          <div className="md:col-span-4 lg:col-span-3 space-y-3.5">
            <BrandLogo variant="dark" size="md" href="/" />
            <p className="text-xs leading-relaxed text-slate-400 max-w-xs">
              Official GATE 2027 Mock Test Series organised under Dhanak 2027 at the Indian
              Institute of Space Science and Technology (IIST).
            </p>
            <p className="text-xs text-slate-400 pt-1">
              © 2027 IGTS. All rights reserved.
            </p>
          </div>

          {/* GATE 2027 Test Series */}
          <div className="md:col-span-4 lg:col-span-3 lg:border-l lg:border-white/10 lg:pl-6 space-y-2.5">
            <h3 className="text-xs font-bold tracking-wide text-white">
              GATE 2027 Test Series
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/tests" className="text-slate-300 hover:text-sky-300 transition">
                  All Mock Packages &amp; Schedule
                </Link>
              </li>
              {tests.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/tests/${t.id}`}
                    className="text-slate-400 hover:text-sky-300 transition"
                  >
                    {t.shortName} | {t.code}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support & Policies */}
          <div className="md:col-span-4 lg:col-span-2 lg:border-l lg:border-white/10 lg:pl-6 space-y-2.5">
            <h3 className="text-xs font-bold tracking-wide text-white">
              Support &amp; Policies
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/about" className="text-slate-400 hover:text-sky-300 transition">
                  About Dhanak 2027
                </Link>
              </li>
              <li>
                <Link href="/faqs" className="text-slate-400 hover:text-sky-300 transition">
                  FAQs
                </Link>
              </li>
              <li>
                <Link href="/contact-us" className="text-slate-400 hover:text-sky-300 transition">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/terms-of-use" className="text-slate-400 hover:text-sky-300 transition">
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="text-slate-400 hover:text-sky-300 transition">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-6 lg:col-span-1 lg:border-l lg:border-white/10 lg:pl-6 space-y-2.5">
            <h3 className="text-xs font-bold tracking-wide text-white whitespace-nowrap">
              Quick Links
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm whitespace-nowrap">
              <li>
                <a
                  href="https://dhanakiist.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-300 font-semibold hover:text-white transition inline-flex items-center gap-1"
                >
                  <span>Dhanak Website</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.instagram.com/dhanak.iist/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-400 hover:text-sky-300 transition"
                >
                  Instagram
                </a>
              </li>
              <li>
                <a
                  href="https://x.com/dhanakiist"
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-400 hover:text-sky-300 transition"
                >
                  X / Twitter
                </a>
              </li>
              <li>
                <a
                  href="https://www.youtube.com/@DhanakIIST"
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-400 hover:text-sky-300 transition"
                >
                  YouTube
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com/in/dhanak-iist-b2ba83bb/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-400 hover:text-sky-300 transition"
                >
                  LinkedIn
                </a>
              </li>
            </ul>
          </div>

          {/* Dhanak 2027 Phoenix Signature */}
          <div className="md:col-span-6 lg:col-span-3 flex items-center justify-start md:justify-end pt-2 lg:pt-1">
            <a
              href="https://dhanakiist.org"
              target="_blank"
              rel="noopener noreferrer"
              title="Visit Official Dhanak Website (dhanakiist.org)"
              className="group flex flex-row-reverse md:flex-row items-center gap-3.5 focus:outline-none"
            >
              <div className="text-left md:text-right leading-none">
                <p
                  className={`${cinzel.className} text-[30px] font-semibold tracking-[0.08em] uppercase bg-gradient-to-b from-[#fff1e4] via-[#f8c9a6] to-[#e48a5c] bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(228,138,92,0.25)] whitespace-nowrap`}
                >
                  Dhanak
                </p>
                <p
                  className={`${cinzel.className} mt-1.5 text-[11px] font-medium tracking-[0.22em] text-[#f3b48c] whitespace-nowrap`}
                  style={{ fontVariant: "small-caps" }}
                >
                  Ember from Ashes
                </p>
                <p className="font-sans text-[10px] font-semibold uppercase tracking-wider text-sky-300/85 group-hover:text-sky-200 mt-1.5 whitespace-nowrap">
                  dhanakiist.org ↗
                </p>
              </div>
              <div className="relative w-16 h-16 rounded-full overflow-hidden bg-black border border-amber-400/60 group-hover:border-amber-300 shadow-[0_0_24px_rgba(245,158,11,0.32)] group-hover:shadow-[0_0_30px_rgba(245,158,11,0.5)] transition flex-shrink-0">
                <Image
                  src="/images/dhanak-logo.png"
                  alt="Dhanak 2027 Phoenix"
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
            </a>
          </div>
        </div>
      </div>

      {/* Sweeping Glowing Horizon Wave */}
      <svg
        viewBox="0 0 1440 60"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute bottom-0 left-0 w-full h-11 sm:h-12 pointer-events-none"
      >
        <defs>
          <linearGradient id="igtsFooterWave" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.25" />
            <stop offset="40%" stopColor="#38bdf8" stopOpacity="0.95" />
            <stop offset="75%" stopColor="#0ea5e9" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <path
          d="M0 38 C 360 6, 760 48, 1120 20 C 1270 10, 1370 14, 1440 22"
          stroke="url(#igtsFooterWave)"
          strokeWidth="2.4"
          fill="none"
        />
        <path
          d="M0 44 C 370 14, 770 52, 1140 26 C 1280 18, 1380 20, 1440 28"
          stroke="#38bdf8"
          strokeOpacity="0.22"
          strokeWidth="6"
          fill="none"
        />
      </svg>
    </footer>
  );
};

export default Footer;
