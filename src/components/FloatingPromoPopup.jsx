"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";

const HIDDEN_ROUTE_PREFIXES = [
  "/registered-tests/attempt-live",
  "/registered-tests/attempt",
  "/admin",
  "/addQuestion",
  "/editQuestion",
  "/deleteQuestion",
  "/previewQuestion",
];

const ACCENT_STYLES = {
  amber: {
    border: "border-amber-300/80 dark:border-amber-500/40",
    badge: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300",
    cta: "bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:via-orange-400 hover:to-amber-400 text-slate-950",
    pill: "border-amber-400/70 dark:border-amber-500/50 bg-white/95 dark:bg-[#121318]/95 text-slate-900 dark:text-amber-100",
    dot: "bg-amber-500",
  },
  sky: {
    border: "border-sky-300/80 dark:border-sky-500/40",
    badge: "bg-sky-100 text-sky-900 dark:bg-sky-500/20 dark:text-sky-300",
    cta: "bg-[#0f4c81] hover:bg-[#0a3963] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950",
    pill: "border-sky-400/70 dark:border-sky-500/50 bg-white/95 dark:bg-[#121318]/95 text-slate-900 dark:text-sky-100",
    dot: "bg-sky-500",
  },
  emerald: {
    border: "border-emerald-300/80 dark:border-emerald-500/40",
    badge: "bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300",
    cta: "bg-emerald-600 hover:bg-emerald-700 text-white",
    pill: "border-emerald-400/70 dark:border-emerald-500/50 bg-white/95 dark:bg-[#121318]/95 text-slate-900 dark:text-emerald-100",
    dot: "bg-emerald-500",
  },
  rose: {
    border: "border-rose-300/80 dark:border-rose-500/40",
    badge: "bg-rose-100 text-rose-900 dark:bg-rose-500/20 dark:text-rose-300",
    cta: "bg-rose-600 hover:bg-rose-700 text-white",
    pill: "border-rose-400/70 dark:border-rose-500/50 bg-white/95 dark:bg-[#121318]/95 text-slate-900 dark:text-rose-100",
    dot: "bg-rose-500",
  },
};

export default function FloatingPromoPopup() {
  const pathname = usePathname() || "";
  const [promos, setPromos] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [hiddenForSession, setHiddenForSession] = useState(false);
  const fetchedRef = useRef(false);

  const shouldHideOnRoute =
    HIDDEN_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix)) ||
    /\/tests\/[^/]+\/enroll/.test(pathname);

  useEffect(() => {
    if (shouldHideOnRoute || fetchedRef.current) return;
    fetchedRef.current = true;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/promos", { cache: "no-store" });
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        const list = Array.isArray(json?.promos) ? json.promos : [];
        setPromos(list);
        if (list.length > 0) {
          const sig = list[0].id + ":" + (list[0].updatedAt || "");
          try {
            if (sessionStorage.getItem("igts_promo_minimized") === sig) {
              setMinimized(true);
            }
            if (sessionStorage.getItem("igts_promo_dismissed") === sig) {
              setHiddenForSession(true);
            }
          } catch {}
        }
      } catch {
        // Silent fail so normal site navigation is unaffected
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [shouldHideOnRoute]);

  useEffect(() => {
    if (promos.length === 0) return;
    const timer = setTimeout(() => setVisible(true), 1400);
    return () => clearTimeout(timer);
  }, [promos.length]);

  if (shouldHideOnRoute || hiddenForSession || promos.length === 0 || !visible) {
    return null;
  }

  const current = promos[activeIndex % promos.length] || promos[0];
  const style = ACCENT_STYLES[current.accent] || ACCENT_STYLES.amber;
  const sig = current.id + ":" + (current.updatedAt || "");

  const handleMinimize = () => {
    setMinimized(true);
    try {
      sessionStorage.setItem("igts_promo_minimized", sig);
    } catch {}
  };

  const handleExpand = () => {
    setMinimized(false);
    try {
      sessionStorage.removeItem("igts_promo_minimized");
    } catch {}
  };

  const handleDismissSession = (e) => {
    e.stopPropagation();
    setHiddenForSession(true);
    try {
      sessionStorage.setItem("igts_promo_dismissed", sig);
    } catch {}
  };

  if (minimized) {
    return (
      <div className="fixed bottom-4 right-4 z-40 flex items-center gap-1.5 animate-in fade-in slide-in-from-bottom-3 duration-300">
        <button
          type="button"
          onClick={handleExpand}
          className={`group flex items-center gap-2.5 pl-3.5 pr-3 py-2.5 rounded-full border shadow-lg backdrop-blur-md text-xs font-bold transition hover:scale-[1.02] ${style.pill}`}
        >
          <span className="relative flex h-2.5 w-2.5">
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${style.dot}`}
            />
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${style.dot}`} />
          </span>
          <span>{current.pillLabel || "DHANAK 2027 Merch"}</span>
          {current.priceTag && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold tabular-nums">
              {current.priceTag}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={handleDismissSession}
          aria-label="Hide merch reminder for this session"
          className="w-7 h-7 rounded-full border border-slate-200 dark:border-neutral-700 bg-white/90 dark:bg-neutral-900/90 text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white text-xs flex items-center justify-center shadow-md transition"
        >
          ✕
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="DHANAK 2027 Merch & Announcement"
      className={`fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[350px] z-40 rounded-2xl border ${style.border} bg-white/95 dark:bg-[#101218]/95 backdrop-blur-md shadow-2xl overflow-hidden transition-all duration-300`}
    >
      {/* Top Accent Bar */}
      <div className="px-4 pt-3.5 pb-2 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${style.badge}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
          {current.badge}
        </span>

        <button
          type="button"
          onClick={handleMinimize}
          aria-label="Minimize merch popup"
          className="w-6 h-6 rounded-full flex items-center justify-center text-xs text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-neutral-800 transition"
        >
          ✕
        </button>
      </div>

      {/* Body with Image + Copy */}
      <div className="px-4 pb-4 space-y-3">
        <div className="flex items-start gap-3.5">
          {current.imageUrl && (
            <div className="relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl overflow-hidden border border-slate-200 dark:border-neutral-800 bg-slate-100 dark:bg-neutral-900 flex-shrink-0">
              <Image
                src={current.imageUrl}
                alt={current.title}
                fill
                sizes="72px"
                unoptimized
                className="object-cover"
              />
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
              {current.title}
            </h3>
            {current.description && (
              <p className="text-xs text-slate-600 dark:text-neutral-300 leading-relaxed line-clamp-3">
                {current.description}
              </p>
            )}
            {(current.priceTag || current.originalPrice) && (
              <div className="flex items-baseline gap-2 pt-0.5 tabular-nums">
                {current.priceTag && (
                  <span className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                    {current.priceTag}
                  </span>
                )}
                {current.originalPrice && (
                  <span className="text-xs text-slate-400 line-through">
                    {current.originalPrice}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Action Row */}
        <div className="flex items-center gap-2 pt-0.5">
          <a
            href={current.ctaUrl}
            target={current.ctaUrl.startsWith("/") ? "_self" : "_blank"}
            rel="noopener noreferrer"
            className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wider text-center shadow-sm transition ${style.cta}`}
          >
            {current.ctaText || "Explore Merch ↗"}
          </a>
          {promos.length > 1 && (
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % promos.length)}
              title="Next announcement"
              className="px-2.5 py-2.5 rounded-xl border border-slate-200 dark:border-neutral-700 text-xs font-bold text-slate-600 dark:text-neutral-300 hover:bg-slate-100 dark:hover:bg-neutral-800 transition"
            >
              {activeIndex + 1}/{promos.length} →
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
