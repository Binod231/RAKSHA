"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DEMO_CASES } from "@/lib/demo";
import { UI, useLang, useT } from "@/components/lang";
import { digits } from "@/lib/format";

const STEPS = [
  { icon: "📷", ne: "सम्झौताको फोटो वा PDF राख्नुहोस्", en: "Photograph or upload the contract" },
  { icon: "🗣️", ne: "सरल नेपालीमा मुख्य सर्त बुझ्नुहोस्", en: "Read the key terms in plain Nepali" },
  { icon: "🚩", ne: "नेपालको कानून र नीति विरुद्ध रातो झण्डा हेर्नुहोस्", en: "See red flags against Nepal's rules, with sources" },
  { icon: "✉️", ne: "प्रश्न र उजुरी पत्र पाउनुहोस्", en: "Get questions to ask and a complaint letter" },
];

export default function Home() {
  const t = useT();
  const { lang } = useLang();
  const [stats, setStats] = useState<{ analyses: number; flags: number } | null>(null);

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then(setStats)
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-10">
      <section className="space-y-4 pt-2">
        <h1 className="text-3xl font-extrabold leading-tight text-blue-950 sm:text-4xl">{t(UI.tagline)}</h1>
        <p className="text-lg text-slate-700">
          {lang === "ne"
            ? "विदेश जानुअघि रोजगार सम्झौताको फोटो खिच्नुहोस्। रक्षाले नेपालीमा बुझाउँछ, कानून र नीति विरुद्ध जाँच्छ, र उजुरी पत्र तयार गर्छ।"
            : "Photograph your job contract before you go abroad. Raksha explains it in Nepali, checks it against Nepal's rules, and drafts a complaint letter."}
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/analyze" className="rounded-lg bg-blue-900 px-6 py-3 text-lg font-bold text-white">
            {t(UI.analyze)}
          </Link>
          <a href="#samples" className="rounded-lg border-2 border-blue-900 px-6 py-3 text-lg font-bold text-blue-900">
            {t(UI.tryDemo)}
          </a>
          <Link href="/verify" className="rounded-lg border-2 border-red-700 px-6 py-3 text-lg font-bold text-red-800">
            {lang === "ne" ? "परमिट वा जागिर ठगी जाँच" : "Is my permit a scam?"}
          </Link>
          <Link href="/agencies" className="rounded-lg border-2 border-blue-900 px-6 py-3 text-lg font-bold text-blue-900">
            {lang === "ne" ? "एजेन्सी जाँच्नुहोस्" : "Check an agency"}
          </Link>
        </div>
      </section>

      <section className="rounded-xl bg-white p-5 shadow-sm">
        <p className="text-lg">
          {lang === "ne"
            ? "एमनेस्टी इन्टरनेसनलको सर्वेक्षणमा नेपाल र मलेसियामा सोधिएका नेपाली श्रमिकमध्ये झण्डै दुई तिहाइले अत्यधिक वा अवैध भर्ना शुल्क तिरेको बताए।"
            : "In an Amnesty International survey in Nepal and Malaysia, almost two-thirds of Nepali migrant workers said they had paid excessive or illegal recruitment fees."}{" "}
          <a
            className="text-sm underline"
            href="https://www.amnesty.org/en/latest/news/2017/12/nepal-migrant-workers-failed-by-government-exploited-by-businesses-2/"
            target="_blank"
            rel="noreferrer"
          >
            {t(UI.source)}
          </a>
        </p>
        {stats && stats.analyses > 0 && (
          <p className="mt-3 rounded bg-blue-50 px-3 py-2 font-semibold text-blue-950" data-testid="live-stats">
            {lang === "ne"
              ? `रक्षाले अहिलेसम्म ${digits(stats.analyses, lang)} सम्झौता जाँच्यो र ${digits(stats.flags, lang)} रातो झण्डा भेट्यो।`
              : `So far Raksha has checked ${stats.analyses} contract${stats.analyses === 1 ? "" : "s"} and found ${stats.flags} red flag${stats.flags === 1 ? "" : "s"}.`}
          </p>
        )}
        <p className="mt-2 text-sm">
          <Link href="/impact" className="underline">{lang === "ne" ? "प्रभाव विवरण हेर्नुहोस्" : "See the impact numbers"}</Link>
        </p>
      </section>

      <section>
        <ol className="grid gap-3 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={i} className="flex items-center gap-3 rounded-lg bg-white p-4 shadow-sm">
              <span className="text-3xl" aria-hidden>{s.icon}</span>
              <span className="font-medium">{lang === "ne" ? s.ne : s.en}</span>
            </li>
          ))}
        </ol>
      </section>

      <section id="samples" className="space-y-3">
        <h2 className="text-2xl font-bold">{t(UI.tryDemo)}</h2>
        <p className="text-slate-600">
          {lang === "ne"
            ? "तीनवटै सम्झौता काल्पनिक हुन्। लगइन चाहिँदैन।"
            : "All three contracts are synthetic. No sign-in needed."}
        </p>
        <ul className="grid gap-3 sm:grid-cols-3">
          {DEMO_CASES.map((c) => (
            <li key={c.slug}>
              <Link href={`/demo/${c.slug}`} className="block h-full rounded-lg border bg-white p-4 shadow-sm hover:border-blue-900">
                <p className="font-bold">{t(c.title)}</p>
                <p className="mt-1 text-sm text-slate-600">{t(c.blurb)}</p>
              </Link>
            </li>
          ))}
        </ul>
        <p className="text-sm text-slate-600">
          {lang === "ne" ? "आफैं परीक्षण गर्न नमूना PDF डाउनलोड गर्नुहोस्:" : "To test the real analysis, download a sample PDF:"}{" "}
          {DEMO_CASES.map((c, i) => (
            <span key={c.slug}>
              {i > 0 && " · "}
              <a className="underline" href={c.file} download>
                {c.slug}
              </a>
            </span>
          ))}
        </p>
      </section>
    </div>
  );
}
