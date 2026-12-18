import Link from "next/link";
import Image from "next/image";

/**
 * Institutional header mark pairing the IIST circular seal with the Dhanak 2027
 * Phoenix emblem and clean IGTS / IIST Thiruvananthapuram typography.
 */
export default function BrandLogo({ variant = "light", size = "md", href = "/" }) {
  const isDark = variant === "dark";
  const imgSize = size === "lg" ? 44 : size === "sm" ? 32 : 38;

  const content = (
    <div className="flex items-center gap-2.5 sm:gap-3 select-none">
      <div className="flex items-center gap-1.5">
        <div
          className={`relative rounded-full overflow-hidden bg-white flex-shrink-0 border ${
            isDark ? "border-white/25" : "border-slate-200"
          }`}
          style={{ width: imgSize, height: imgSize }}
          title="Indian Institute of Space Science and Technology (IIST)"
        >
          <Image
            src="/images/iist-logo.png"
            alt="IIST Official Seal"
            fill
            sizes="44px"
            className="object-cover"
            priority
          />
        </div>
        <div
          className={`relative rounded-full overflow-hidden bg-black flex-shrink-0 border ${
            isDark ? "border-amber-400/50" : "border-slate-300"
          }`}
          style={{ width: imgSize, height: imgSize }}
          title="Dhanak 2027"
        >
          <Image
            src="/images/logo.png"
            alt="Dhanak 2027 Emblem"
            fill
            sizes="44px"
            className="object-cover"
            priority
          />
        </div>
      </div>

      <div className="flex flex-col leading-none">
        <span
          className={`font-extrabold tracking-tight text-base sm:text-lg whitespace-nowrap ${
            isDark ? "text-white" : "text-[#0b2545] dark:text-white"
          }`}
        >
          IGTS
        </span>
        <span
          className={`hidden sm:block text-[11px] font-medium mt-0.5 whitespace-nowrap ${
            isDark ? "text-slate-300" : "text-slate-500 dark:text-neutral-400"
          }`}
        >
          IIST Thiruvananthapuram
        </span>
      </div>
    </div>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
