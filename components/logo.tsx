import { useId } from "react";

/**
 * The Raksha mark: a shield (protection) with the Himal and a pagoda, stupa and Dharahara (Nepal), and a contract page
 * with a check in front ("your contract was checked"). The crimson cap is kept from the first logo.
 * The browser-tab icon (app/icon.svg) is a simpler version, because the temples are too small to read below 40 px.
 */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const shield = "M32 2.5C39 6.3 48 8.6 58 9v21.5c0 15.6-10.6 26.8-26 32.5C16.6 57.3 6 46.1 6 30.5V9c10-.4 19-2.7 26-6.5z";
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`g${id}`} x1="14" y1="4" x2="50" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2b6cc4" />
          <stop offset="1" stopColor="#0a2a57" />
        </linearGradient>
        <clipPath id={`c${id}`}>
          <path d={shield} />
        </clipPath>
      </defs>
      <path d={shield} fill={`url(#g${id})`} />
      <g clipPath={`url(#c${id})`}>
        <path d="M0 40 L14 27 L20 32 L30 17 L37 26 L44 20 L52 29 L64 24 L64 64 L0 64Z" fill="#5a8fd3" opacity="0.6" />
        <path d="M14 27 L11.8 30 L14 29.4 L15.6 30.6 L16.8 29.2Z M44 20 L41.4 23.6 L43.5 23 L45.2 24.4 L47 22.6Z" fill="#ffffff" />
        <path d="M0 48 Q18 42 32 46 T64 44 V64 H0Z" fill="#0a2a57" />
        <g fill="#081f3f">
          <rect x="0" y="52" width="64" height="12" />
          <path d="M25 52 A7 7 0 0 1 39 52Z" />
          <rect x="30.2" y="44" width="3.6" height="2.6" />
          <rect x="14.5" y="48" width="5" height="4" />
          <path d="M12 48 L22 48 L20 45.4 L14 45.4Z M13.6 45.4 L20.4 45.4 L18.8 43 L15.2 43Z" />
          <path d="M45.8 52 L48.2 52 L47.7 40 L46.3 40Z M46 40 A1 1 0 0 1 48 40Z" />
        </g>
        <path d="M0 0H64V12.4C54 11.8 40 9.2 32 4.6 24 9.2 10 11.8 0 12.4z" fill="#d7263d" />
      </g>
      <path d="M23 15 H36 L41 20 V40 H23 Z" fill="#ffffff" stroke="#0a2a57" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M36 15 V20 H41" fill="#dce8f8" stroke="#0a2a57" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M26 21 H33 M26 24.5 H37" stroke="#8fb2e3" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M26.5 31 L30 34.5 L37.5 27" fill="none" stroke="#0a2a57" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
/** Mark plus wordmark. `tone="light"` is for dark backgrounds. */
export function Logo({ tone = "dark", sub, extra }: { tone?: "dark" | "light"; sub?: string; extra?: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className="h-9 w-9 drop-shadow-sm sm:h-10 sm:w-10" />
      <span className="flex flex-col leading-none">
        <span translate="no" suppressHydrationWarning className={`text-lg font-extrabold tracking-tight sm:text-xl ${tone === "light" ? "text-white" : "text-blue-950"}`}>
          रक्षा <span className={tone === "light" ? "text-blue-200" : "text-blue-700"}>Raksha</span>
        </span>
        {sub && <span className={`mt-1 hidden text-[11px] font-medium sm:block ${tone === "light" ? "text-blue-200/90" : "text-slate-500"}`}>{sub}</span>}
        {extra}
      </span>
    </span>
  );
}
