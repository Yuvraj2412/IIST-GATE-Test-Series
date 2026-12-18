"use client";
import Link from "next/link";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";

const NavbarLite = () => {
  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 dark:bg-[#07132c]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-screen-xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <BrandLogo variant="light" size="sm" href="/" />
        <nav className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
          <Link href="/home" className="hover:text-slate-900 dark:hover:text-white transition">
            Home
          </Link>
          <Link href="/tests" className="hover:text-slate-900 dark:hover:text-white transition">
            Tests
          </Link>
          <Link href="/faqs" className="hidden sm:inline hover:text-slate-900 dark:hover:text-white transition">
            FAQs
          </Link>
          <a
            href="https://dhanakiist.org"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden md:inline-flex items-center gap-1 font-semibold text-[#1565c0] dark:text-sky-400 hover:text-[#0b2545] dark:hover:text-sky-200 transition"
          >
            <span>Dhanak 2027</span>
            <span aria-hidden="true">↗</span>
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
};

export default NavbarLite;
