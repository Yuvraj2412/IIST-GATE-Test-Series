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
      <svg className="w-3 h-3 text-slate-200 flex-shrink-0" viewBox="0 0 512 512" fill="currentColor" aria-hidden="true">
        <path d="M389.2 48h70.6L305.6 224.2 487 464H345L233.7 318.6 106.5 464H35.8L200.7 275.5 26.8 48H172.4L272.9 180.9 389.2 48zM364.4 421.8h39.1L151.1 88h-42L364.4 421.8z" />
      </svg>
    ),
  },
];

const Footer = () => {
  return (
    <footer className="relative bg-gradient-to-b from-[#07132c] via-[#050d1e] to-[#030712] text-slate-300 border-t border-white/10 overflow-hidden">
      {/* Subtle atmospheric ember & cosmic glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-amber-500/[0.06] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-sky-500/[0.07] blur-3xl"
      />

      <div className="relative z-10 max-w-screen-xl mx-auto px-5 sm:px-6 lg:px-8 pt-12 pb-10">
        {/* Top 3-Column Spacious Arrangement matching DHANAK Footer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
          {/* Left Column: DHANAK / IGTS Wordmark + Description + Social Pill Buttons */}
          <div className="lg:col-span-5 space-y-5">
            <a
              href="https://dhanakiist.org"
              target="_blank"
              rel="noopener noreferrer"
              title="Visit Official Dhanak Website (dhanakiist.org)"
              className="group inline-flex items-center gap-3.5 focus:outline-none"
            >
              <div className="relative w-12 h-12 rounded-full overflow-hidden bg-black border border-amber-400/50 group-hover:border-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.28)] transition flex-shrink-0">
                <Image
                  src="/images/dhanak-logo.png"
                  alt="Dhanak 2027 Phoenix"
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
              <div className="leading-none">
                <p
                  className={`${cinzel.className} text-3xl sm:text-[32px] font-semibold tracking-[0.08em] uppercase bg-gradient-to-b from-[#fff1e4] via-[#f8c9a6] to-[#e48a5c] bg-clip-text text-transparent`}
                >
                  Dhanak.
                </p>
                <p
                  className={`${cinzel.className} mt-1 text-[11px] font-medium tracking-[0.2em] text-[#f3b48c]`}
                  style={{ fontVariant: "small-caps" }}
                >
                  Ember from Ashes · IGTS GATE 2027
                </p>
              </div>
            </a>

            <p className="text-sm leading-relaxed text-slate-400 max-w-md">
              Official GATE 2027 Mock Test Series organised under Dhanak 2027 at the Indian
              Institute of Space Science and Technology.
            </p>

            {/* Social Pill Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 bg-white/[0.03] hover:border-amber-400/50 hover:bg-white/[0.08] text-[11px] font-bold tracking-[0.14em] text-slate-200 transition"
                >
                  {item.icon}
                  <span>{item.label}</span>
                </a>
              ))}
            </div>
          </div>

          {/* Middle Column: — EXPLORE (Clean 2-Column Link Grid, no Test Series column) */}
          <div className="lg:col-span-4 space-y-5 lg:pt-1">
            <div className="flex items-center gap-3">
              <span className="h-[1.5px] w-6 bg-[#e48a5c]" aria-hidden="true" />
              <h3 className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#f3b48c]">
                Explore
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-x-8 gap-y-4 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.1em]">
              <Link href="/home" className="text-slate-200 hover:text-sky-300 transition">
                Home
              </Link>
              <Link href="/about" className="text-slate-200 hover:text-sky-300 transition">
                About
              </Link>
              <Link href="/faqs" className="text-slate-200 hover:text-sky-300 transition">
                FAQs
              </Link>
              <Link href="/dashboard" className="text-slate-200 hover:text-sky-300 transition">
                Dashboard
              </Link>
              <Link href="/contact-us" className="text-slate-200 hover:text-sky-300 transition">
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

          {/* Right Column: Festival Badge + Right-Aligned Institutional Info */}
          <div className="lg:col-span-3 flex flex-col items-start lg:items-end justify-between gap-8 lg:h-full lg:pt-0.5">
            <a
              href="https://dhanakiist.org"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-white/15 bg-white/[0.03] hover:border-sky-400/40 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-200 transition"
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

            <div className="text-left lg:text-right text-xs leading-relaxed text-slate-400 space-y-1">
              <p className="text-slate-300">
                © 2027 Indian Institute of Space Science and Technology
              </p>
              <p>Dept. of Space, Govt. of India</p>
              <p>Valiamala, Thiruvananthapuram – 695547</p>
            </div>
          </div>
        </div>

        {/* Bottom Hairline Policy & Payments Strip */}
        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            <Link href="/privacy-policy" className="hover:text-white transition">
              Privacy Policy
            </Link>
            <Link href="/terms-of-use" className="hover:text-white transition">
              Terms &amp; Conditions
            </Link>
            <Link href="/terms-of-use" className="hover:text-white transition">
              Refund &amp; Cancellation Policy
            </Link>
            <Link href="/contact-us" className="hover:text-white transition">
              Contact Us
            </Link>
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Payments Secured by Razorpay
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
