"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DEMO_CASES } from "@/lib/demo";
import { UI, useLang, useT } from "@/components/lang";
import { digits } from "@/lib/format";
import {
  ArrowRightIcon,
  BuildingIcon,
  CameraIcon,
  DownloadIcon,
  FileTextIcon,
  FlagIcon,
  LanguagesIcon,
  ShieldAlertIcon,
  ShieldIcon,
} from "@/components/icons";

const STEPS = [
  {
    Icon: CameraIcon,
    ne: "सम्झौताको फोटो वा PDF राख्नुहोस्",
    en: "Photograph or upload the contract",
    subNe: "मोबाइलबाट सिधै फोटो वा PDF (४ पेजसम्म)",
    subEn: "Direct camera capture or PDF, up to 4 pages",
  },
  {
    Icon: LanguagesIcon,
    ne: "सरल नेपालीमा मुख्य सर्त बुझ्नुहोस्",
    en: "Read the key terms in plain Nepali",
    subNe: "तलब, कामको घण्टा, कटौती र बासस्थानको सारांश",
    subEn: "Clear summary of wage, hours, deductions, and housing",
  },
  {
    Icon: FlagIcon,
    ne: "नेपालको कानून र नीति विरुद्ध रातो झण्डा हेर्नुहोस्",
    en: "See red flags against Nepal's rules, with sources",
    subNe: "निःशुल्क भिसा नीति, वैदेशिक रोजगार ऐन र ILO मापदण्ड",
    subEn: "Checked against Free-Visa policy, 2064 Act, and ILO indicators",
  },
  {
    Icon: FileTextIcon,
    ne: "प्रश्न र उजुरी पत्र पाउनुहोस्",
    en: "Get questions to ask and a complaint letter",
    subNe: "हस्ताक्षरअघि सोध्ने प्रश्न र विभागका लागि तयार उजुरी",
    subEn: "Pre-signing questions and a DoFE-ready complaint draft",
  },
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
    <div className="space-y-12">
      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold tracking-wide text-blue-900">
          <ShieldIcon className="h-3.5 w-3.5" />
          <span>{lang === "ne" ? "वैदेशिक रोजगार सम्झौता जाँच" : "Foreign Employment Contract Guardian"}</span>
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">{t(UI.tagline)}</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
          {lang === "ne"
            ? "विदेश जानुअघि रोजगार सम्झौताको फोटो खिच्नुहोस्। रक्षाले नेपालीमा बुझाउँछ, कानून र नीति विरुद्ध जाँच्छ, र उजुरी पत्र तयार गर्छ।"
            : "Photograph your job contract before you go abroad. Raksha explains it in Nepali, checks it against Nepal's rules, and drafts a complaint letter."}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/analyze"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-3 text-base font-bold text-white shadow-sm transition-colors hover:bg-blue-800"
          >
            <span>{t(UI.analyze)}</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
          <a
            href="#samples"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            <span>{t(UI.tryDemo)}</span>
          </a>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5 border-t border-slate-100 pt-4">
          <Link
            href="/verify"
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50/70 px-3.5 py-2 text-sm font-semibold text-red-900 transition-colors hover:bg-red-100/70"
          >
            <ShieldAlertIcon className="h-4 w-4 text-red-700" />
            <span>{lang === "ne" ? "परमिट वा जागिर ठगी जाँच" : "Is my permit a scam?"}</span>
          </Link>
          <Link
            href="/agencies"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100"
          >
            <BuildingIcon className="h-4 w-4 text-slate-600" />
            <span>{lang === "ne" ? "एजेन्सी जाँच्नुहोस्" : "Check an agency"}</span>
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <p className="text-base leading-relaxed text-slate-700 sm:text-lg">
          {lang === "ne"
            ? "एमनेस्टी इन्टरनेसनलको सर्वेक्षणमा नेपाल र मलेसियामा सोधिएका नेपाली श्रमिकमध्ये झण्डै दुई तिहाइले अत्यधिक वा अवैध भर्ना शुल्क तिरेको बताए।"
            : "In an Amnesty International survey in Nepal and Malaysia, almost two-thirds of Nepali migrant workers said they had paid excessive or illegal recruitment fees."}{" "}
          <a
            className="inline-flex items-center text-sm font-medium text-blue-800 underline decoration-blue-300 underline-offset-2 hover:text-blue-950"
            href="https://www.amnesty.org/en/latest/news/2017/12/nepal-migrant-workers-failed-by-government-exploited-by-businesses-2/"
            target="_blank"
            rel="noreferrer"
          >
            {t(UI.source)}
          </a>
        </p>
        {stats && stats.analyses > 0 && (
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/80 px-4 py-3 text-sm font-semibold text-blue-950 sm:text-base"
            data-testid="live-stats"
          >
            <span>
              {lang === "ne"
                ? `रक्षाले अहिलेसम्म ${digits(stats.analyses, lang)} सम्झौता जाँच्यो र ${digits(stats.flags, lang)} रातो झण्डा भेट्यो।`
                : `So far Raksha has checked ${stats.analyses} contract${stats.analyses === 1 ? "" : "s"} and found ${stats.flags} red flag${stats.flags === 1 ? "" : "s"}.`}
            </span>
            <Link href="/impact" className="text-sm font-bold text-blue-800 underline underline-offset-2 hover:text-blue-950">
              {lang === "ne" ? "प्रभाव विवरण हेर्नुहोस्" : "See the impact numbers"}
            </Link>
          </div>
        )}
        {(!stats || stats.analyses === 0) && (
          <p className="mt-3 text-sm">
            <Link href="/impact" className="font-medium text-blue-800 underline underline-offset-2 hover:text-blue-950">
              {lang === "ne" ? "प्रभाव विवरण हेर्नुहोस्" : "See the impact numbers"}
            </Link>
          </p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {lang === "ne" ? "कसरी काम गर्छ" : "How it works"}
        </h2>
        <ol className="grid gap-3.5 sm:grid-cols-2">
          {STEPS.map((s, i) => {
            const StepIcon = s.Icon;
            return (
              <li
                key={i}
                className="flex items-start gap-3.5 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-900">
                  <StepIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {lang === "ne" ? `चरण ${digits(i + 1, lang)}` : `Step ${i + 1}`}
                  </p>
                  <p className="font-bold leading-snug text-slate-900">{lang === "ne" ? s.ne : s.en}</p>
                  <p className="mt-1 text-sm text-slate-600">{lang === "ne" ? s.subNe : s.subEn}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section id="samples" className="space-y-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{t(UI.tryDemo)}</h2>
          <p className="mt-1 text-sm text-slate-600">
            {lang === "ne"
              ? "तीनवटै सम्झौता काल्पनिक हुन्। लगइन चाहिँदैन।"
              : "All three contracts are synthetic. No sign-in needed."}
          </p>
        </div>
        <ul className="grid gap-3.5 sm:grid-cols-3">
          {DEMO_CASES.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/demo/${c.slug}`}
                className="group flex h-full flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-all hover:border-blue-800 hover:shadow-sm"
              >
                <div>
                  <p className="font-bold text-slate-900 group-hover:text-blue-900">{t(c.title)}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{t(c.blurb)}</p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-800">
                  {lang === "ne" ? "विश्लेषण हेर्नुहोस्" : "View analysis"}
                  <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          <span className="font-medium">
            {lang === "ne" ? "आफैं परीक्षण गर्न नमूना PDF डाउनलोड गर्नुहोस्:" : "To test the real analysis, download a sample PDF:"}
          </span>
          <div className="flex flex-wrap gap-2">
            {DEMO_CASES.map((c) => (
              <a
                key={c.slug}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-800 hover:text-blue-900"
                href={c.file}
                download
              >
                <DownloadIcon className="h-3.5 w-3.5" />
                <span>{c.slug}.pdf</span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
