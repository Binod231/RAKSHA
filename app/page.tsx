"use client";
import dynamic from "next/dynamic";
import { HoloResultCard } from "@/components/holo-result-card";

// The map's outlines are about 45 KB, so they load after the headline and buttons are on screen.
const MigrationMap = dynamic(() => import("@/components/migration-map").then((m) => m.MigrationMap), {
  ssr: false,
  loading: () => <div className="aspect-[640/330] w-full animate-pulse rounded-[28px] border border-slate-200 bg-white" aria-hidden="true" />,
});
import { FeatureBookshelf } from "@/components/feature-bookshelf";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DEMO_CASES } from "@/lib/demo";
import { UI, useLang, useT } from "@/components/lang";
import { digits } from "@/lib/format";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  BuildingIcon,
  CameraIcon,
  CheckCircleIcon,
  DownloadIcon,
  FileTextIcon,
  FlagIcon,
  LanguagesIcon,
  LockIcon,
  ShieldAlertIcon,
  XCircleIcon,
} from "@/components/icons";

type Bi = { ne: string; en: string };

const STEPS: { Icon: typeof CameraIcon; title: Bi; sub: Bi }[] = [
  {
    Icon: CameraIcon,
    title: { ne: "फोटो वा PDF राख्नुहोस्", en: "Photograph or upload" },
    sub: { ne: "मोबाइलबाट सिधै, ४ पेजसम्म", en: "Straight from your phone, up to 4 pages" },
  },
  {
    Icon: LanguagesIcon,
    title: { ne: "सरल नेपालीमा बुझ्नुहोस्", en: "Read it in plain Nepali" },
    sub: { ne: "तलब, समय, कटौती, बासस्थान", en: "Wage, hours, deductions, housing" },
  },
  {
    Icon: FlagIcon,
    title: { ne: "रातो झण्डा हेर्नुहोस्", en: "See the red flags" },
    sub: { ne: "कानून र नीतिको स्रोत सहित", en: "With the law or policy behind each" },
  },
  {
    Icon: FileTextIcon,
    title: { ne: "प्रश्न र उजुरी पाउनुहोस्", en: "Get questions and a complaint" },
    sub: { ne: "हस्ताक्षरअघि सोध्ने कुरा र विभागका लागि पत्र", en: "What to ask before signing, and a letter for DoFE" },
  },
];

const FEATURES: { Icon: typeof CameraIcon; title: Bi; body: Bi }[] = [
  {
    Icon: LanguagesIcon,
    title: { ne: "आफ्नै भाषामा बुझाइ", en: "Explained in your language" },
    body: {
      ne: "अंग्रेजी, मलय, अरबी वा अन्य भाषाको सम्झौता नेपाली र अंग्रेजीमा बुझाइन्छ।",
      en: "Contracts in English, Malay, Arabic and more, explained in Nepali and English.",
    },
  },
  {
    Icon: FlagIcon,
    title: { ne: "स्रोत सहितको रातो झण्डा", en: "Red flags with sources" },
    body: {
      ne: "हरेक झण्डासँग वैदेशिक रोजगार ऐन वा आधिकारिक नीतिको स्रोत देखाइन्छ।",
      en: "Every flag points to the Foreign Employment Act or an official policy.",
    },
  },
  {
    Icon: CheckCircleIcon,
    title: { ne: "पैसा र वाचाको हिसाब", en: "Money and promises" },
    body: {
      ne: "कति तिर्नुपर्छ, कति तिर्न मिल्दैन, र एजेन्टले भनेको कुरा सम्झौतामा छ कि छैन।",
      en: "What you pay, what is not allowed, and whether the contract matches what the agent said.",
    },
  },
  {
    Icon: BuildingIcon,
    title: { ne: "एजेन्सी र केन्द्र जाँच", en: "Agency and centre check" },
    body: {
      ne: "विभागको दर्ता सूचीमा एजेन्सी, स्वास्थ्य र तालिम केन्द्र प्रत्यक्ष खोज्नुहोस्।",
      en: "Search agencies, medical and training centres live in DoFE's register.",
    },
  },
  {
    Icon: ShieldAlertIcon,
    title: { ne: "परमिट ठगीका संकेत", en: "Permit scam warning signs" },
    body: {
      ne: "नक्कली परमिट वा जागिरको प्रस्ताव चिन्ने प्रश्न, र विभागमा कसरी यकिन गर्ने।",
      en: "Questions that spot fake permits and job offers, and how to confirm with DoFE.",
    },
  },
  {
    Icon: LockIcon,
    title: { ne: "तपाईंको फाइल सुरक्षित", en: "Your file stays private" },
    body: {
      ne: "फाइल सुरक्षित गरिँदैन। नतिजा मात्र राखिन्छ, र परिवारसँग सेयर गर्न सकिन्छ।",
      en: "The file is never stored. Only the result is kept, and you can share it with family.",
    },
  },
];

const VERDICT_STYLE = {
  bad: { bar: "bg-red-700", pill: "bg-red-50 text-red-800 ring-red-200", Icon: XCircleIcon, label: { ne: "हस्ताक्षर नगर्नुहोस्", en: "Do not sign" } },
  risky: { bar: "bg-amber-500", pill: "bg-amber-50 text-amber-900 ring-amber-200", Icon: AlertTriangleIcon, label: { ne: "जोखिमपूर्ण", en: "Risky" } },
  good: { bar: "bg-emerald-600", pill: "bg-emerald-50 text-emerald-800 ring-emerald-200", Icon: CheckCircleIcon, label: { ne: "रातो झण्डा भेटिएन", en: "No red flags" } },
} as const;

export default function Home() {
  const t = useT();
  const { lang } = useLang();
  const ne = lang === "ne";
  const [stats, setStats] = useState<{ analyses: number; flags: number } | null>(null);

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then(setStats)
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Hero: the illustration is the section's background. Text and the bare map sit in its empty upper part, so nothing covers the art. */}
      <section className="relative left-1/2 -mt-6 flex min-h-[calc(100svh-4.5rem)] w-screen -translate-x-1/2 bg-[#f6f0e4] bg-[url(/brand/background.jpeg)] bg-[length:max(100%,900px)_auto] bg-[position:40%_calc(100%+max(2vw,18px))] bg-no-repeat sm:-mt-8">
        {/* Text hugs the left edge and the map the right edge, so the hero is only as tall as the map plus the art below it. */}
        <div className="mx-auto grid w-full max-w-[1500px] grid-cols-1 items-start gap-5 px-4 pb-[calc(max(100vw,900px)*0.17)] pt-5 text-slate-900 sm:px-8 sm:pt-6 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] xl:px-12">
          <div className="rise min-w-0 xl:ml-[3.5vw] xl:mt-[3.5vw] xl:max-w-sm">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl xl:text-4xl xl:leading-[1.12]">{t(UI.tagline)}</h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg xl:max-w-md">
              {ne
                ? "सम्झौताको फोटो खिच्नुहोस्। रक्षाले नेपालीमा बुझाउँछ र कानूनसँग जाँच्छ।"
                : "Photograph your contract. Raksha explains it in Nepali and checks it against Nepal's law."}
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href="/analyze"
                className="inline-flex items-center justify-center gap-2 rounded-md border-2 border-[#14284b] bg-[#14284b] px-4 py-2 text-sm font-bold text-[#fbf6ec] shadow-[3px_3px_0_rgb(20_40_75/0.22)] transition-transform hover:-translate-y-px active:translate-y-px"
              >
                <span>{t(UI.analyze)}</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <a
                href="#samples"
                className="inline-flex items-center justify-center rounded-md border-2 border-[#14284b] bg-[#f6efdf]/80 px-4 py-2 text-sm font-bold text-[#14284b] transition-colors hover:bg-[#eadfc9]"
              >
                {t(UI.tryDemo)}
              </a>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[#14284b]">
              <Link href="/verify" className="inline-flex items-center gap-1 underline decoration-[#14284b]/40 decoration-dotted underline-offset-4 hover:decoration-solid">
                <ShieldAlertIcon className="h-3.5 w-3.5 text-accent" />
                {ne ? "परमिट ठगी जाँच" : "Is my permit a scam?"}
              </Link>
              <Link href="/agencies" className="inline-flex items-center gap-1 underline decoration-[#14284b]/40 decoration-dotted underline-offset-4 hover:decoration-solid">
                <BuildingIcon className="h-3.5 w-3.5" />
                {ne ? "एजेन्सी जाँच्नुहोस्" : "Check an agency"}
              </Link>
              <Link href="/learn" className="inline-flex items-center gap-1 underline decoration-[#14284b]/40 decoration-dotted underline-offset-4 hover:decoration-solid">
                <FlagIcon className="h-3.5 w-3.5" />
                {ne ? "जानुअघि जान्नुहोस्" : "Know before you go"}
              </Link>
            </div>
          </div>
          {/* Real labour-approval numbers by district, refreshed from DoFE's monthly reports. */}
          <div className="w-full min-w-0 max-w-[780px] xl:justify-self-end">
            <MigrationMap bare />
          </div>
        </div>
      </section>

      <div className="space-y-16 pb-4 pt-4 sm:space-y-20">
      {/* Why it matters */}
      <section className="card grid gap-6 p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
        <div className="flex items-baseline gap-2 sm:flex-col sm:items-start sm:gap-0">
          <span className="text-5xl font-extrabold leading-none tracking-tight text-blue-900 sm:text-6xl">{ne ? "२/३" : "2 in 3"}</span>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{ne ? "श्रमिकले अवैध शुल्क तिरे" : "paid illegal or excess fees"}</span>
        </div>
        <div>
          <p className="text-base leading-relaxed text-slate-700 sm:text-lg">
            {ne
              ? "एमनेस्टी इन्टरनेसनलको सर्वेक्षणमा नेपाल र मलेसियामा सोधिएका नेपाली श्रमिकमध्ये झण्डै दुई तिहाइले अत्यधिक वा अवैध भर्ना शुल्क तिरेको बताए।"
              : "In an Amnesty International survey in Nepal and Malaysia, almost two-thirds of Nepali migrant workers said they had paid excessive or illegal recruitment fees."}{" "}
            <a
              className="text-sm font-semibold text-blue-800 underline decoration-blue-300 underline-offset-2 hover:text-blue-950"
              href="https://www.amnesty.org/en/latest/news/2017/12/nepal-migrant-workers-failed-by-government-exploited-by-businesses-2/"
              target="_blank"
              rel="noreferrer"
            >
              {t(UI.source)}
            </a>
          </p>
          {stats && stats.analyses > 0 ? (
            <div
              className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-300 border-l-4 border-l-blue-900 bg-white px-4 py-3 text-sm font-semibold text-blue-950"
              data-testid="live-stats"
            >
              <span>
                {ne
                  ? `रक्षाले अहिलेसम्म ${digits(stats.analyses, lang)} सम्झौता जाँच्यो र ${digits(stats.flags, lang)} रातो झण्डा भेट्यो।`
                  : `So far Raksha has checked ${stats.analyses} contract${stats.analyses === 1 ? "" : "s"} and found ${stats.flags} red flag${stats.flags === 1 ? "" : "s"}.`}
              </span>
              <Link href="/impact" className="font-bold text-blue-800 underline underline-offset-2 hover:text-blue-950">
                {ne ? "प्रभाव विवरण" : "See the impact"}
              </Link>
            </div>
          ) : (
            <p className="mt-3 text-sm">
              <Link href="/impact" className="font-semibold text-blue-800 underline underline-offset-2 hover:text-blue-950">
                {ne ? "प्रभाव विवरण हेर्नुहोस्" : "See the impact numbers"}
              </Link>
            </p>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="space-y-6">
        <div className="max-w-2xl">
          <h2 className="section-title">{ne ? "हस्ताक्षरअघि चाहिने सबै कुरा" : "Everything you need before you sign"}</h2>
          <p className="mt-2 text-slate-600">
            {ne ? "एआईले सम्झौताको तथ्य मात्र पढ्छ। रातो झण्डा तोक्ने काम निश्चित नियमले गर्छ, र हरेकको स्रोत देखाइन्छ।" : "The AI only reads the facts. Fixed rules decide the red flags, and each one shows its source."}
          </p>
        </div>
        <FeatureBookshelf features={FEATURES} ne={ne} />
      </section>

      {/* How it works */}
      <section className="space-y-6">
        <h2 className="section-title">{ne ? "कसरी काम गर्छ" : "How it works"}</h2>
        <ol className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-slate-300 to-transparent lg:block" aria-hidden="true" />
          {STEPS.map(({ Icon, title, sub }, i) => (
            <li key={i} className="relative flex gap-4 lg:flex-col lg:gap-3">
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-blue-900 shadow-card ring-2 ring-slate-200">
                <Icon className="h-5 w-5" />
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[11px] font-extrabold text-white">
                  {digits(i + 1, lang)}
                </span>
              </span>
              <div>
                <h3 className="font-bold leading-snug text-slate-950">{t(title)}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{t(sub)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Samples */}
      <section id="samples" className="space-y-5">
        <div>
          <h2 className="section-title">{t(UI.tryDemo)}</h2>
          <p className="mt-1.5 text-slate-600">
            {ne ? "तीनवटै सम्झौता काल्पनिक हुन्। लगइन चाहिँदैन।" : "All three contracts are synthetic. No sign-in needed."}
          </p>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[300px_1fr]">
          <div className="mx-auto w-[300px] max-w-full">
            <HoloResultCard ne={ne} />
          </div>
        <ul className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
          {DEMO_CASES.map((c) => {
            const v = VERDICT_STYLE[c.slug];
            return (
              <li key={c.slug}>
                <Link
                  href={`/demo/${c.slug}`}
                  className="card group relative flex h-full flex-col justify-between overflow-hidden p-5 pt-6 transition-all hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <span className={`absolute inset-x-0 top-0 h-1.5 ${v.bar}`} aria-hidden="true" />
                  <div>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${v.pill}`}>
                      <v.Icon className="h-3.5 w-3.5" />
                      {t(v.label)}
                    </span>
                    <p className="mt-3 text-lg font-bold leading-snug text-slate-950 group-hover:text-blue-900">{t(c.title)}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{t(c.blurb)}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-blue-800">
                    {ne ? "विश्लेषण हेर्नुहोस्" : "View analysis"}
                    <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        </div>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
          <span className="font-medium">
            {ne ? "आफैं परीक्षण गर्न नमूना PDF डाउनलोड गर्नुहोस्:" : "To test the real analysis, download a sample PDF:"}
          </span>
          <div className="flex flex-wrap gap-2">
            {DEMO_CASES.map((c) => (
              <a
                key={c.slug}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-blue-900 transition-colors hover:bg-white"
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

      {/* Closing call to action */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-blue-900 px-6 py-10 text-center text-white shadow-lift sm:px-10">
        <div className="pointer-events-none absolute -left-16 -bottom-16 -z-10 h-56 w-56 rounded-full bg-[radial-gradient(closest-side,rgb(215_38_61/0.35),transparent)]" aria-hidden="true" />
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t(UI.tagline)}</h2>
        <p className="mx-auto mt-2 max-w-xl text-blue-100">
          {ne ? "साइन इन गरेर आफ्नो सम्झौता हस्ताक्षरअघि जाँच्नुहोस्।" : "Sign in and check your own contract before you sign."}
        </p>
        <Link href="/analyze" className="btn mt-6 bg-white text-blue-950 shadow-lift hover:bg-blue-50">
          <span>{t(UI.analyze)}</span>
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </section>
      </div>
    </div>
  );
}
