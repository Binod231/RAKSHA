"use client";
import { useSpeech } from "./use-speech";
import { useLang } from "./lang";
import { SpeakerIcon, StopSquareIcon } from "./icons";

/**
 * Reads text aloud with the phone's own voice. Nothing is sent to a server.
 * When the phone has no voice for the language, it says so instead of staying silent.
 */
export function ListenButton({
  id,
  text,
  size = "md",
  tone = "light",
  quiet = false,
}: {
  id: string;
  text: string;
  size?: "md" | "lg";
  tone?: "light" | "dark";
  /** show nothing, not an explanation, when listening is unavailable (used where the main button already explains) */
  quiet?: boolean;
}) {
  const { lang } = useLang();
  const ne = lang === "ne";
  const s = useSpeech(id, lang);

  const label = s.speaking ? (ne ? "रोक्नुहोस्" : "Stop") : ne ? "सुन्नुहोस्" : "Listen";
  const big = size === "lg";
  const palette =
    tone === "dark"
      ? "border-white/60 bg-white text-slate-950 hover:bg-white/90"
      : "border-blue-900 bg-blue-900 text-white hover:bg-blue-800";

  if (!s.available) {
    if (quiet) return null;
    return (
      <p className="text-xs text-slate-600" data-testid="listen-unavailable">
        {ne
          ? "यो फोनमा नेपाली आवाज छैन, त्यसैले सुन्न मिल्दैन। अर्को ब्राउजर वा फोन प्रयोग गरेर हेर्नुहोस्।"
          : "This phone has no voice for this language, so listening is not available here."}
      </p>
    );
  }
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => s.toggle(text)}
        aria-pressed={s.speaking}
        className={`inline-flex items-center gap-2 rounded-xl border font-bold shadow-sm transition-colors ${palette} ${
          big ? "min-h-14 px-6 py-3 text-lg" : "min-h-11 px-4 py-2 text-sm"
        }`}
      >
        {s.speaking ? <StopSquareIcon className={big ? "h-6 w-6" : "h-5 w-5"} /> : <SpeakerIcon className={big ? "h-6 w-6" : "h-5 w-5"} />}
        <span>{label}</span>
      </button>
      {s.fallback && ne && (
        <span className="text-xs text-slate-600">हिन्दी आवाजले पढ्छ (नेपाली आवाज यो फोनमा छैन)।</span>
      )}
    </span>
  );
}
