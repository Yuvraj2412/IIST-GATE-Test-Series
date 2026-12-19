"use client";
import Link from "next/link";
import { useSelector } from "react-redux";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";

const NavbarLite = () => {
  const { uid } = useSelector((state) => state.auth);
  const isLoggedIn = Boolean(uid);

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 dark:bg-black/95 backdrop-blur-md border-b border-slate-200 dark:border-neutral-800">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <BrandLogo variant="light" size="sm" href="/" />
        <div className="flex items-center gap-2.5 sm:gap-3">
          <ThemeToggle />
          {isLoggedIn && (
            <Link
              href="/dashboard"
              className="inline-flex items-center px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-[#12519e] to-[#1976d2] hover:from-[#0e3f7d] hover:to-[#1565c0] shadow-sm transition whitespace-nowrap"
            >
              Dashboard
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default NavbarLite;
