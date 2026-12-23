import Link from "next/link";
import Image from "next/image";
import React from "react";
import { Cinzel } from "next/font/google";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const SOCIAL_LINKS = [
  {
    label: "INSTAGRAM",
    href: "https://www.instagram.com/dhanak.iist/",
    icon: (
      <svg className="w-3.5 h-3.5 text-pink-400 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9Zm9.25 2.25a1 1 0 1 1 0 2 1 1 0 0 1 0-2ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
        />
      </svg>
    ),
  },
  {
    label: "LINKEDIN",
    href: "https://www.linkedin.com/in/dhanak-iist-b2ba83bb/",
    icon: (
      <svg className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M4.98 3.5C4.98 4.88 3.86 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.5 8h4V23h-4V8zm7.5 0h3.8v2.05h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V23h-4v-7.8c0-1.86-.03-4.25-2.59-4.25-2.59 0-2.99 2.02-2.99 4.12V23h-4V8z" />
      </svg>
    ),
  },
  {
    label: "YOUTUBE",
    href: "https://www.youtube.com/@DhanakIIST",
    icon: (
      <svg className="w-3.5 h-3.5 text-red-500 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1C24 15.9 24 12 24 12s0-3.9-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
      </svg>
    ),
  },
  {
    label: "TWITTER",
    href: "https://x.com/dhanakiist",
    icon: (
      <svg className="w-3 h-3 text-neutral-100 flex-shrink-0" viewBox="0 0 512 512" fill="currentColor" aria-hidden="true">
        <path d="M389.2 48h70.6L305.6 224.2 487 464H345L233.7 318.6 106.5 464H35.8L200.7 275.5 26.8 48H172.4L272.9 180.9 389.2 48zM364.4 421.8h39.1L151.1 88h-42L364.4 421.8z" />
      </svg>
    ),
  },
];

const Footer = () => {
  return (
    <footer className="relative bg-[#070709] dark:bg-black text-neutral-200 border-t border-white/15 dark:border-neutral-800 overflow-hidden">
      {/* Subtle warm ember glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -left-20 w-72 h-72 rounded-full bg-amber-500/[0.06] blur-3xl"
      />

      <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-6 pt-8 pb-5">
        {/* Compact 3-Column DHANAK-Style Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left: DHANAK / IGTS Identity + Social Pills */}
          <div className="md:col-span-5 space-y-3">
            <a
              href="https://dhanakiist.org"
              target="_blank"
              rel="noopener noreferrer"
              title="Visit Official Dhanak Website (dhanakiist.org)"
              className="group inline-flex items-center gap-3 focus:outline-none"
            >
              <div className="relative w-11 h-11 rounded-full overflow-hidden bg-black border border-amber-400/50 group-hover:border-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.25)] transition flex-shrink-0">
                <Image
                  src="/images/dhanak-logo.png"
                  alt="Dhanak 2027 Phoenix"
                  fill
                  sizes="44px"
                  className="object-cover"
                />
              </div>
              <div className="leading-none">
                <p
                  className={`${cinzel.className} text-[26px] sm:text-[28px] font-semibold tracking-[0.08em] uppercase bg-gradient-to-b from-[#fff1e4] via-[#f8c9a6] to-[#e48a5c] bg-clip-text text-transparent`}
                >
                  Dhanak.
                </p>
                <p
                  className={`${cinzel.className} mt-1 text-[10px] font-medium tracking-[0.18em] text-[#f3b48c]`}
                  style={{ fontVariant: "small-caps" }}
                >
                  Ember from Ashes · IGTS GATE 2027
                </p>
              </div>
            </a>

            <p className="text-xs sm:text-[13px] leading-relaxed text-neutral-300 max-w-sm">
              Official GATE 2027 Mock Test Series organised under Dhanak 2027 at the Indian
              Institute of Space Science and Technology.
            </p>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/25 bg-white/[0.06] hover:border-amber-400/70 hover:bg-white/[0.12] text-[10px] font-bold tracking-[0.12em] text-neutral-100 transition"
                >
                  {item.icon}
                  <span>{item.label}</span>
                </a>
              ))}
            </div>
          </div>

          {/* Middle: Compact — EXPLORE 2-Column Link Grid */}
          <div className="md:col-span-3 space-y-3 md:pt-1">
            <div className="flex items-center gap-2.5">
              <span className="h-[1.5px] w-5 bg-[#e48a5c]" aria-hidden="true" />
              <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#f3b48c]">
                Explore
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-x-5 gap-y-2.5 text-xs font-semibold uppercase tracking-[0.08em]">
              <Link href="/home" className="text-neutral-100 hover:text-sky-300 transition">
                Home
              </Link>
              <Link href="/tests" className="text-neutral-100 hover:text-sky-300 transition">
                Mock Tests
              </Link>
              <Link href="/about" className="text-neutral-100 hover:text-sky-300 transition">
                About
              </Link>
              <Link href="/faqs" className="text-neutral-100 hover:text-sky-300 transition">
                FAQs
              </Link>
              <Link href="/contact-us" className="text-neutral-100 hover:text-sky-300 transition">
                Contact
              </Link>
              <a
                href="https://dhanakiist.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300 hover:text-white transition inline-flex items-center gap-1"
              >
                <span>Dhanak</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          {/* Right: Compact Festival Badge + Institutional Info */}
          <div className="md:col-span-4 flex flex-col items-start md:items-end justify-between gap-4 md:pt-0.5">
            <a
              href="https://dhanakiist.org"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/25 bg-white/[0.06] hover:border-sky-400/50 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-100 transition"
            >
              <span className="relative w-4 h-4 rounded-full overflow-hidden bg-white flex-shrink-0">
                <Image
                  src="/images/iist-logo.png"
                  alt="IIST Seal"
                  fill
                  sizes="16px"
                  className="object-cover"
                />
              </span>
              <span>IGTS · DHANAK 2027</span>
            </a>

            <div className="text-left md:text-right text-xs leading-relaxed text-neutral-300 space-y-0.5">
              <p className="text-neutral-200 font-medium">
                © 2027 Indian Institute of Space Science &amp; Technology
              </p>
              <p>Dept. of Space, Govt. of India</p>
              <p>Valiamala, Thiruvananthapuram – 695547</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tight High-Contrast Policy Row on Matching Black Background */}
      <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-6">
        <div className="border-t border-white/15 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-200">
            <Link href="/privacy-policy" className="hover:text-white transition">
              Privacy Policy
            </Link>
            <Link href="/terms-of-use" className="hover:text-white transition">
              Terms &amp; Conditions
            </Link>
            <Link href="/terms-of-use#refund-policy" className="hover:text-white transition">
              Refund &amp; Cancellation Policy
            </Link>
            <Link href="/contact-us" className="hover:text-white transition">
              Contact Us
            </Link>
          </div>

          <a
            href="https://tiqr.events"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-300 hover:text-white transition"
          >
            Payments by TiQr Events
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
