import type { AnalysisResult, Flag, Verdict } from "./types";
import { moneyView } from "./calc";
import { digits, fmt } from "./format";

type Lang = "ne" | "en";

const HEADLINE: Record<Verdict, { ne: string; en: string }> = {
  safe: { ne: "कुनै रातो झण्डा भेटिएन", en: "No red flags found" },
  risky: { ne: "जोखिमपूर्ण: सोधेर मात्र हस्ताक्षर गर्नुहोस्", en: "Risky: ask questions before signing" },
  do_not_sign: { ne: "हस्ताक्षर नगर्नुहोस्", en: "Do not sign" },
};

/** Flags that count as a red flag in the verdict line (notes do not). */
export const seriousCount = (flags: Flag[]) => flags.filter((f) => f.severity !== "low").length;

/** One short line under the verdict: how many problems, and the money in plain words. */
export function verdictLine(data: AnalysisResult, lang: Lang): string {
  const n = seriousCount(data.flags);
  const m = moneyView(data.terms);
  const parts: string[] = [];
  if (lang === "ne") {
    parts.push(n === 0 ? "कुनै रातो झण्डा भेटिएन।" : `${digits(n, lang)} वटा रातो झण्डा भेटियो।`);
    if (m.feesAskedNpr > 0) parts.push(`तपाईंले तिर्नुपर्ने: रु ${fmt(m.feesAskedNpr, lang)}।`);
    if (m.mustNotPayNpr > 0) parts.push(`कम्तीमा रु ${fmt(m.mustNotPayNpr, lang)} तिर्नु पर्दैन।`);
  } else {
    parts.push(n === 0 ? "No red flags found." : `${n} red flag${n === 1 ? "" : "s"} found.`);
    if (m.feesAskedNpr > 0) parts.push(`You are asked to pay NPR ${fmt(m.feesAskedNpr, lang)}.`);
    if (m.mustNotPayNpr > 0) parts.push(`At least NPR ${fmt(m.mustNotPayNpr, lang)} should not be charged to you.`);
  }
  return parts.join(" ");
}

/** What the "listen" button reads for the whole result: verdict, the line above, then the most serious flags. */
export function resultSpeech(data: AnalysisResult, lang: Lang): string {
  const order = { high: 0, medium: 1, low: 2 } as const;
  const top = [...data.flags].sort((a, b) => order[a.severity] - order[b.severity]).slice(0, 3);
  const stop = lang === "ne" ? "।" : ".";
  const out = [HEADLINE[data.verdict][lang] + stop, verdictLine(data, lang)];
  if (top.length) {
    out.push(lang === "ne" ? "मुख्य समस्या:" : "Main problems:");
    for (const f of top) out.push(f.title[lang] + stop);
    out.push(
      lang === "ne"
        ? "हरेक रातो झण्डामा सुन्नुहोस् थिचेर कारण र के गर्ने सुन्न सकिन्छ।"
        : "Use the Listen button on each red flag to hear why it matters and what to do.",
    );
  }
  return out.join(" ");
}

/** What the "listen" button on one red flag reads. */
export function flagSpeech(f: Flag, lang: Lang): string {
  return lang === "ne"
    ? `${f.title.ne}। किन समस्या हो: ${f.why.ne} के गर्ने: ${f.action.ne}`
    : `${f.title.en}. Why it matters: ${f.why.en} What to do: ${f.action.en}`;
}

/** Browser voice language tags to try, best first. Nepali shares its script with Hindi, so a Hindi voice is the fallback. */
export const VOICE_TAGS: Record<Lang, string[]> = { ne: ["ne", "hi"], en: ["en"] };

export type VoicePick = { voice: SpeechSynthesisVoice | null; exact: boolean };

/** Choose the best installed voice for the language, and say whether it is the language itself or a fallback. */
export function pickVoice(voices: SpeechSynthesisVoice[], lang: Lang): VoicePick {
  const tags = VOICE_TAGS[lang];
  for (let i = 0; i < tags.length; i++) {
    const v = voices.find((x) => x.lang.toLowerCase().replace("_", "-").split("-")[0] === tags[i]);
    if (v) return { voice: v, exact: i === 0 };
  }
  return { voice: null, exact: false };
}

/** Chrome stops reading long text after about 15 seconds, so read it a sentence or two at a time. */
export function chunk(text: string, max = 180): string[] {
  const sentences = text.match(/[^।.?!]+[।.?!]?/g) ?? [text];
  const out: string[] = [];
  let cur = "";
  for (const s of sentences) {
    if ((cur + s).length > max && cur) {
      out.push(cur.trim());
      cur = "";
    }
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** The short message sent to family. It has the verdict and the money, never the name of the worker or the employer. */
export function shareText(data: AnalysisResult, lang: Lang): string {
  const site = "https://raksha.amplify.app";
  return lang === "ne"
    ? `रक्षा: ${HEADLINE[data.verdict].ne}। ${verdictLine(data, lang)} सम्झौता हस्ताक्षर गर्नुअघि यसलाई सँगै हेरौं। ${site}`
    : `Raksha: ${HEADLINE[data.verdict].en}. ${verdictLine(data, lang)} Please look at this with me before I sign. ${site}`;
}
