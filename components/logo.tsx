import { useId } from "react";

/** The Raksha mark: a shield with a crimson cap and a white check. Same artwork as app/icon.svg. */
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
        <path d="M0 0H64V12.4C54 11.8 40 9.2 32 4.6 24 9.2 10 11.8 0 12.4z" fill="#d7263d" />
      </g>
      <path d="M19.5 35 28.5 44 45 25" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Mark plus wordmark. `tone="light"` is for dark backgrounds. */
export function Logo({ tone = "dark", sub }: { tone?: "dark" | "light"; sub?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className="h-9 w-9 drop-shadow-sm sm:h-10 sm:w-10" />
      <span className="flex flex-col leading-none">
        <span translate="no" suppressHydrationWarning className={`text-lg font-extrabold tracking-tight sm:text-xl ${tone === "light" ? "text-white" : "text-blue-950"}`}>
          रक्षा <span className={tone === "light" ? "text-blue-200" : "text-blue-700"}>Raksha</span>
        </span>
        {sub && <span className={`mt-1 hidden text-[11px] font-medium sm:block ${tone === "light" ? "text-blue-200/90" : "text-slate-500"}`}>{sub}</span>}
      </span>
    </span>
  );
}
