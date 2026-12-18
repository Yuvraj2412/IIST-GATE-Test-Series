"use client";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";

const NavbarLite = () => {
  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 dark:bg-black/95 backdrop-blur-md border-b border-slate-200 dark:border-neutral-800">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <BrandLogo variant="light" size="sm" href="/" />
        <ThemeToggle />
      </div>
    </header>
  );
};

export default NavbarLite;
