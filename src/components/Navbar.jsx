"use client";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
import { signOut } from "@/libs/supabase/authClient";
import { useSelector } from "react-redux";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";

export default function Navbar() {
  const pathname = usePathname();
  const { uid, userDetails } = useSelector((state) => state.auth);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountExpanded, setAccountExpanded] = useState(false);
  const accountPillRef = useRef(null);

  const userRole = userDetails?.user?.role || userDetails?.role || null;
  const isAdmin = userRole === "admin" || userRole === "testAdmin";

  useEffect(() => {
    setIsLoggedIn(Boolean(uid));
  }, [uid]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountExpanded(false);
  }, [pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (accountPillRef.current && !accountPillRef.current.contains(e.target)) {
        setAccountExpanded(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const isActive = (href) => pathname === href || pathname?.startsWith(`${href}/`);

  const handleSignOut = async () => {
    await signOut();
    window.location.href = "/";
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 dark:bg-black/95 backdrop-blur-md border-b border-slate-200/80 dark:border-neutral-800 shadow-[0_2px_14px_rgba(15,23,42,0.04)]">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[70px] flex items-center justify-between gap-4">
        <BrandLogo variant="light" size="md" href="/" />

        {/* Minimal Center Nav: Signed-in Workspace Only */}
        {isLoggedIn && (
          <nav className="hidden md:flex items-center gap-7 h-full">
            <Link
              href="/registered-tests"
              className={`relative h-full inline-flex items-center text-sm whitespace-nowrap transition-colors ${
                isActive("/registered-tests")
                  ? "text-[#0b2545] dark:text-white font-bold"
                  : "text-slate-600 dark:text-neutral-300 font-medium hover:text-slate-950 dark:hover:text-white"
              }`}
            >
              My Tests
              {isActive("/registered-tests") && (
                <span className="absolute bottom-3 left-0 right-0 h-[2.5px] rounded-full bg-[#1565c0] dark:bg-sky-400" />
              )}
            </Link>
            <Link
              href="/dashboard/results"
              className={`relative h-full inline-flex items-center text-sm whitespace-nowrap transition-colors ${
                pathname?.startsWith("/dashboard/results")
                  ? "text-[#0b2545] dark:text-white font-bold"
                  : "text-slate-600 dark:text-neutral-300 font-medium hover:text-slate-950 dark:hover:text-white"
              }`}
            >
              Results
              {pathname?.startsWith("/dashboard/results") && (
                <span className="absolute bottom-3 left-0 right-0 h-[2.5px] rounded-full bg-[#1565c0] dark:bg-sky-400" />
              )}
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className={`relative h-full inline-flex items-center text-sm whitespace-nowrap transition-colors ${
                  isActive("/admin")
                    ? "text-amber-600 dark:text-amber-300 font-bold"
                    : "text-amber-700 dark:text-amber-400 font-semibold hover:text-amber-900 dark:hover:text-amber-200"
                }`}
              >
                Admin
                {isActive("/admin") && (
                  <span className="absolute bottom-3 left-0 right-0 h-[2.5px] rounded-full bg-amber-500" />
                )}
              </Link>
            )}
          </nav>
        )}

        {/* Right Controls: Single Theme Cycle Button + Single Overlapping Auth/Account Pill */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <ThemeToggle />

          {isLoggedIn ? (
            <div
              ref={accountPillRef}
              onMouseEnter={() => setAccountExpanded(true)}
              onMouseLeave={() => setAccountExpanded(false)}
              className="group relative inline-flex items-center"
            >
              {/* Overlapping Slide-Out Sign Out Pill (emerges from behind Dashboard pill) */}
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                tabIndex={accountExpanded ? 0 : -1}
                className={`relative z-0 inline-flex items-center justify-center gap-1.5 rounded-full text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/90 border border-rose-200 dark:border-rose-800/80 hover:bg-rose-100 dark:hover:bg-rose-900 transition-all duration-300 ease-out overflow-hidden whitespace-nowrap ${
                  accountExpanded
                    ? "max-w-[130px] pl-4 pr-7 py-2 -mr-5 opacity-100 pointer-events-auto"
                    : "max-w-0 px-0 py-2 mr-0 opacity-0 border-transparent pointer-events-none"
                }`}
              >
                <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                </svg>
                <span>Sign Out</span>
              </button>

              {/* Foreground Unified Dashboard Pill */}
              <div className="relative z-10 inline-flex items-center rounded-full bg-gradient-to-r from-[#12519e] to-[#1976d2] hover:from-[#0e3f7d] hover:to-[#1565c0] text-white shadow-sm transition">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 pl-4 pr-2.5 sm:pl-5 sm:pr-3 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
                >
                  <span>Dashboard</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setAccountExpanded((prev) => !prev)}
                  aria-label="Toggle sign out option"
                  aria-expanded={accountExpanded}
                  className="inline-flex items-center justify-center pr-3 pl-1 py-2 border-l border-white/20 hover:bg-white/10 rounded-r-full transition"
                >
                  <svg
                    className={`w-3.5 h-3.5 transition-transform duration-300 ${
                      accountExpanded ? "rotate-180" : "rotate-0"
                    }`}
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 4L6 8l4 4" />
                  </svg>
                </button>
              </div>
            </div>
          ) : (
            <div className="inline-flex items-center rounded-full p-0.5 bg-slate-100 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800">
              <Link
                href="/sign-in"
                className="inline-flex items-center px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-slate-700 dark:text-neutral-200 hover:text-slate-950 dark:hover:text-white transition whitespace-nowrap"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex items-center px-3.5 sm:px-5 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-[#12519e] to-[#1976d2] hover:from-[#0e3f7d] hover:to-[#1565c0] shadow-sm transition whitespace-nowrap"
              >
                Register
              </Link>
            </div>
          )}

          {/* Mobile Hamburger (Signed-in quick links on < md) */}
          {isLoggedIn && (
            <button
              type="button"
              aria-label="Toggle workspace menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-900 border border-slate-200 dark:border-neutral-800 transition"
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
          )}
        </div>
      </div>

      {/* Compact Mobile Drawer for Signed-In Workspace */}
      {isLoggedIn && mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-neutral-800 bg-white dark:bg-black">
          <div className="px-4 py-3 space-y-1">
            <Link
              href="/registered-tests"
              className="block px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-900"
            >
              My Tests
            </Link>
            <Link
              href="/dashboard/results"
              className="block px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-900"
            >
              Results
            </Link>
            <Link
              href="/dashboard"
              className="block px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-neutral-900"
            >
              Dashboard
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className="block px-4 py-2.5 rounded-lg text-sm font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50"
              >
                Admin Console →
              </Link>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full mt-1 px-4 py-2.5 rounded-lg text-sm font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 text-left"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
