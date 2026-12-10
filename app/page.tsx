"use client";
import dynamic from "next/dynamic";
import { HoloResultCard } from "@/components/holo-result-card";

// The map's outlines are about 45 KB, so they load after the headline and buttons are on screen.
const MigrationMap = dynamic(() => import("@/components/migration-map").then((m) => m.MigrationMap), {
  ssr: false,
  loading: () => <div className="aspect-[640/330] w-full animate-pulse rounded-[28px] border border-white/10 bg-white/5" aria-hidden="true" />,
});
import { FeatureBookshelf } from "@/components/feature-bookshelf";
import Link from "next/link";
import { NepalSkyline } from "@/components/nepal-scene";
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
      {/* Hero */}
      {/* The hero sits directly on the illustrated sky of the site background. */}
      <section className="relative z-10 px-1 pb-6 pt-2 text-white sm:px-2 sm:pb-10 sm:pt-6">
        <div className="space-y-10 sm:space-y-12">
          <div className="rise max-w-3xl">
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl sm:leading-[1.12]">{t(UI.tagline)}</h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-blue-100 sm:text-lg">
              {ne
                ? "विदेश जानुअघि रोजगार सम्झौताको फोटो खिच्नुहोस्। रक्षाले नेपालीमा बुझाउँछ, नेपालको कानून र नीतिसँग जाँच्छ, र उजुरी पत्र तयार गर्छ।"
                : "Photograph your job contract before you go abroad. Raksha explains it in Nepali, checks it against Nepal's laws and policy, and drafts a complaint letter."}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/analyze" className="btn w-full bg-white text-blue-950 shadow-lift hover:bg-blue-50 sm:w-auto">
                <span>{t(UI.analyze)}</span>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <a href="#samples" className="btn w-full border border-white/30 bg-white/5 text-white hover:bg-white/15 sm:w-auto">
                {t(UI.tryDemo)}
              </a>
            </div>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
              <Link href="/verify" className="inline-flex items-center gap-1.5 text-blue-50 underline-offset-4 hover:underline">
                <ShieldAlertIcon className="h-4 w-4 text-red-300" />
                {ne ? "परमिट वा जागिर ठगी जाँच" : "Is my permit a scam?"}
              </Link>
              <Link href="/agencies" className="inline-flex items-center gap-1.5 text-blue-50 underline-offset-4 hover:underline">
                <BuildingIcon className="h-4 w-4 text-blue-200" />
                {ne ? "एजेन्सी जाँच्नुहोस्" : "Check an agency"}
              </Link>
            </div>
            <ul className="mt-7 flex flex-wrap gap-2 text-xs font-medium text-blue-100">
              {[
                { Icon: LockIcon, text: ne ? "फाइल सुरक्षित गरिँदैन" : "File never stored" },
                { Icon: BuildingIcon, text: ne ? "विभागको दर्तामा १,७८२ एजेन्सी" : "1,782 agencies from DoFE's register" },
                { Icon: FlagIcon, text: ne ? "हरेक झण्डामा स्रोत" : "A source on every flag" },
              ].map(({ Icon, text }) => (
                <li key={text} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
                  <Icon className="h-3.5 w-3.5 text-blue-200" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          {/* Real labour-approval numbers by district, refreshed from DoFE's monthly reports. Wider than the text on
              large screens, so the map can be big. */}
          <div className="relative left-1/2 w-[min(78rem,calc(100vw-1.5rem))] -translate-x-1/2">
            <MigrationMap />
          </div>
        </div>
      </section>

      {/* The story band runs edge to edge under the hero; the sections below sit on its night-blue ground. */}
      <NepalSkyline className="relative left-1/2 -mt-24 w-screen -translate-x-1/2 sm:-mt-40" />
      <div className="night space-y-16 pb-4 sm:space-y-20">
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
              className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-950"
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
          <h2 className="section-title text-white">{ne ? "हस्ताक्षरअघि चाहिने सबै कुरा" : "Everything you need before you sign"}</h2>
          <p className="mt-2 text-blue-100">
            {ne ? "एआईले सम्झौताको तथ्य मात्र पढ्छ। रातो झण्डा तोक्ने काम निश्चित नियमले गर्छ, र हरेकको स्रोत देखाइन्छ।" : "The AI only reads the facts. Fixed rules decide the red flags, and each one shows its source."}
          </p>
        </div>
        <FeatureBookshelf features={FEATURES} ne={ne} />
      </section>

      {/* How it works */}
      <section className="space-y-6">
        <h2 className="section-title text-white">{ne ? "कसरी काम गर्छ" : "How it works"}</h2>
        <ol className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-blue-300/50 to-transparent lg:block" aria-hidden="true" />
          {STEPS.map(({ Icon, title, sub }, i) => (
            <li key={i} className="relative flex gap-4 lg:flex-col lg:gap-3">
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-blue-900 shadow-card ring-2 ring-blue-300/40">
                <Icon className="h-5 w-5" />
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[11px] font-extrabold text-white">
                  {digits(i + 1, lang)}
                </span>
              </span>
              <div>
                <h3 className="font-bold leading-snug text-white">{t(title)}</h3>
                <p className="mt-1 text-sm leading-relaxed text-blue-200">{t(sub)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Samples */}
      <section id="samples" className="space-y-5">
        <div>
          <h2 className="section-title text-white">{t(UI.tryDemo)}</h2>
          <p className="mt-1.5 text-blue-100">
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
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-blue-100">
          <span className="font-medium">
            {ne ? "आफैं परीक्षण गर्न नमूना PDF डाउनलोड गर्नुहोस्:" : "To test the real analysis, download a sample PDF:"}
          </span>
          <div className="flex flex-wrap gap-2">
            {DEMO_CASES.map((c) => (
              <a
                key={c.slug}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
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
      <section className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-white/5 px-6 py-10 text-center text-white sm:px-10">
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
