"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { signOut } from "@/libs/supabase/authClient";
import { useSelector } from "react-redux";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";

const PUBLIC_LINKS = [
  { href: "/home", label: "Home" },
  { href: "/tests", label: "Mock Tests" },
  { href: "/about", label: "About" },
  { href: "/faqs", label: "FAQs" },
  { href: "/contact-us", label: "Contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { uid, userDetails } = useSelector((state) => state.auth);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const userRole = userDetails?.user?.role || userDetails?.role || null;
  const isAdmin = userRole === "admin" || userRole === "testAdmin";

  useEffect(() => {
    setIsLoggedIn(Boolean(uid));
  }, [uid]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const isActive = (href) => {
    if (href === "/home" && (pathname === "/" || pathname === "/home")) return true;
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 dark:bg-[#07132c]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 shadow-[0_2px_14px_rgba(15,23,42,0.04)]">
      <div className="max-w-screen-xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-5">
        <BrandLogo variant="light" size="md" href="/" />

        {/* Flat Top-Level Links */}
        <nav className="hidden lg:flex items-center gap-6 xl:gap-7 h-full">
          {PUBLIC_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative h-full inline-flex items-center text-sm whitespace-nowrap transition-colors ${
                  active
                    ? "text-[#0b2545] dark:text-white font-bold"
                    : "text-slate-600 dark:text-slate-300 font-medium hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {link.label}
                {active && (
                  <span className="absolute bottom-3 left-0 right-0 h-[2.5px] rounded-full bg-[#1565c0] dark:bg-[#38bdf8]" />
                )}
              </Link>
            );
          })}

          <a
            href="https://dhanakiist.org"
            target="_blank"
            rel="noopener noreferrer"
            title="Visit Official Dhanak Website (dhanakiist.org)"
            className="h-full inline-flex items-center gap-1 text-sm font-semibold text-[#1565c0] dark:text-sky-400 hover:text-[#0b2545] dark:hover:text-sky-200 whitespace-nowrap transition-colors"
          >
            <span>Dhanak 2027</span>
            <svg
              className="w-3.5 h-3.5 opacity-80"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 11L11 5M6.5 5H11v4.5" />
            </svg>
          </a>

          {isLoggedIn && (
            <>
              <span className="h-4 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
              <Link
                href="/registered-tests"
                className={`relative h-full inline-flex items-center text-sm whitespace-nowrap transition-colors ${
                  isActive("/registered-tests")
                    ? "text-[#0b2545] dark:text-white font-bold"
                    : "text-slate-700 dark:text-slate-300 font-medium hover:text-[#1565c0] dark:hover:text-sky-300"
                }`}
              >
                My Tests
                {isActive("/registered-tests") && (
                  <span className="absolute bottom-3 left-0 right-0 h-[2.5px] rounded-full bg-[#1565c0] dark:bg-[#38bdf8]" />
                )}
              </Link>
              <Link
                href="/dashboard/results"
                className={`relative h-full inline-flex items-center text-sm whitespace-nowrap transition-colors ${
                  pathname?.startsWith("/dashboard/results")
                    ? "text-[#0b2545] dark:text-white font-bold"
                    : "text-slate-700 dark:text-slate-300 font-medium hover:text-[#1565c0] dark:hover:text-sky-300"
                }`}
              >
                Results
                {pathname?.startsWith("/dashboard/results") && (
                  <span className="absolute bottom-3 left-0 right-0 h-[2.5px] rounded-full bg-[#1565c0] dark:bg-[#38bdf8]" />
                )}
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  className={`relative h-full inline-flex items-center text-sm whitespace-nowrap transition-colors ${
                    isActive("/admin")
                      ? "text-[#1565c0] dark:text-amber-300 font-bold"
                      : "text-amber-700 dark:text-amber-300 font-semibold hover:text-amber-800 dark:hover:text-amber-200"
                  }`}
                >
                  Admin
                  {isActive("/admin") && (
                    <span className="absolute bottom-3 left-0 right-0 h-[2.5px] rounded-full bg-amber-500" />
                  )}
                </Link>
              )}
            </>
          )}
        </nav>

        {/* Theme Switcher + Auth Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center">
            <ThemeToggle />
          </div>

          {isLoggedIn ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  window.location.href = "/";
                }}
                className="hidden md:inline-flex items-center px-3 py-2 rounded-full text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Logout
              </button>
              <Link
                href="/dashboard"
                className="inline-flex items-center px-3.5 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-[#12519e] to-[#1976d2] hover:from-[#0e3f7d] hover:to-[#1565c0] shadow-sm transition whitespace-nowrap"
              >
                Dashboard
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/sign-in"
                className="hidden sm:inline-flex items-center px-3 py-2 rounded-full text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition whitespace-nowrap"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex items-center px-3.5 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-[#12519e] to-[#1976d2] hover:from-[#0e3f7d] hover:to-[#1565c0] shadow-sm transition whitespace-nowrap"
              >
                Register
              </Link>
            </div>
          )}

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition"
          >
            {mobileMenuOpen ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#07132c] max-h-[calc(100vh-4rem)] overflow-y-auto">
          <div className="px-4 py-4 space-y-1.5">
            <div className="flex items-center justify-between px-3 py-2 mb-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Appearance
              </span>
              <ThemeToggle showLabels />
            </div>

            {PUBLIC_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`block px-4 py-3 rounded-lg text-base font-medium transition ${
                    active
                      ? "bg-sky-50 dark:bg-sky-500/15 text-[#12519e] dark:text-sky-300 font-semibold"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}

            <a
              href="https://dhanakiist.org"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between px-4 py-3 rounded-lg text-base font-semibold text-[#1565c0] dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-slate-800/70 transition"
            >
              <span>Dhanak 2027 Official Website</span>
              <span aria-hidden="true">↗</span>
            </a>

            {isLoggedIn && (
              <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                <Link
                  href="/registered-tests"
                  className="block px-4 py-3 rounded-lg text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                >
                  My Tests
                </Link>
                <Link
                  href="/dashboard/results"
                  className="block px-4 py-3 rounded-lg text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                >
                  Results
                </Link>
                <Link
                  href="/dashboard"
                  className="block px-4 py-3 rounded-lg text-base font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70"
                >
                  Dashboard
                </Link>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className="block px-4 py-3 rounded-lg text-base font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10"
                  >
                    Admin Console →
                  </Link>
                )}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 sm:hidden">
              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    window.location.href = "/";
                  }}
                  className="w-full px-4 py-3 rounded-lg text-base font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 transition text-center"
                >
                  Logout
                </button>
              ) : (
                <Link
                  href="/sign-in"
                  className="block w-full px-4 py-3 rounded-lg text-base font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 transition text-center"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
