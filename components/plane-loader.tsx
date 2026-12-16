"use client";
import { useLang } from "./lang";

/** A small side-view aeroplane in the logo's navy, with a crimson tail fin. */
export function PlaneIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 24" className={className} aria-hidden="true" focusable="false">
      <path d="M2 11.5 C2 9.5 4 8.6 6 8.6 H34 C41 8.6 46 10.2 46 12 C46 13.8 41 15.4 34 15.4 H8 C4.5 15.4 2 14 2 11.5Z" fill="#fffcf5" stroke="#0e2d58" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M17 9 L11 1.5 H16 L28 9Z" fill="#14284b" />
      <path d="M17 15 L11 22.5 H16 L28 15Z" fill="#0e2d58" />
      <path d="M5 9 L2 3 H7 L11 9Z" fill="#b5232f" />
      <path d="M36 10.4 H42 M30 10.4 H33" stroke="#265ea9" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Page-sized loading visual: the plane flies along a dotted route between two clouds. */
export function PlaneLoader({ label, compact = false }: { label?: string; compact?: boolean }) {
  const { lang } = useLang();
  const text = label ?? (lang === "ne" ? "लोड हुँदैछ…" : "Loading…");
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-4 px-4 ${compact ? "py-6" : "min-h-[55vh] gap-5 py-16"}`}>
      <div className="relative h-20 w-full max-w-sm overflow-hidden" aria-hidden="true">
        <svg viewBox="0 0 320 80" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
          <path d="M4 62 C80 62 110 18 160 18 S250 58 316 30" fill="none" stroke="#a99b84" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />
          <circle cx="4" cy="62" r="4" fill="#0e2d58" />
          <circle cx="316" cy="30" r="4" fill="#b5232f" />
        </svg>
        <span className="plane-fly absolute left-0 top-0">
          <span className="plane-bob block">
            <PlaneIcon className="h-9 w-[4.5rem]" />
          </span>
        </span>
        <span className="cloud absolute left-[8%] top-2 h-3 w-12 rounded-full bg-slate-200" />
        <span className="cloud cloud-2 absolute right-[6%] top-12 h-3 w-16 rounded-full bg-slate-200" />
      </div>
      <p className="text-center text-base font-bold text-blue-950">{text}</p>
    </div>
  );
}
