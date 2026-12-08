"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DEMO_CASES } from "@/lib/demo";
import { hasBackendConfiguration } from "@/lib/backend";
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

/** A small, static picture of what a result looks like. It uses the numbers of the synthetic sample contract. */
function ResultPreview({ ne }: { ne: boolean }) {
  const flags: { sev: "high" | "med"; text: Bi; src: string }[] = [
    { sev: "high", text: { ne: "पासपोर्ट कम्पनीले राख्ने", en: "The company keeps your passport" }, src: "ILO" },
    { sev: "high", text: { ne: "सेवा शुल्क रु ८५,००० (सीमा रु १०,०००)", en: "Service charge NPR 85,000 (limit NPR 10,000)" }, src: "s. 24, 53" },
    { sev: "med", text: { ne: "तलबबाट कटौती हुने", en: "Deductions from your salary" }, src: "s. 25" },
  ];
  return (
    <div className="rise-2 relative mx-auto w-full max-w-sm rounded-2xl bg-white p-4 text-slate-900 shadow-lift ring-1 ring-black/5" aria-hidden="true">
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        <span>{ne ? "नमूना नतिजा" : "Sample result"}</span>
        <span>{ne ? "काल्पनिक सम्झौता" : "Synthetic contract"}</span>
      </div>
      <div className="mt-2.5 flex items-center gap-3 rounded-xl bg-red-700 px-4 py-3 text-white">
        <XCircleIcon className="h-8 w-8 shrink-0" />
        <div>
          <p className="text-lg font-extrabold leading-tight">{ne ? "हस्ताक्षर नगर्नुहोस्" : "Do not sign"}</p>
          <p className="text-xs text-red-100">{ne ? "१४ वटा रातो झण्डा भेटियो" : "14 red flags found"}</p>
        </div>
      </div>
      <ul className="mt-3 space-y-2">
        {flags.map((f, i) => (
          <li key={i} className={`rounded-lg border-l-4 px-3 py-2 ${f.sev === "high" ? "border-red-600 bg-red-50" : "border-amber-500 bg-amber-50"}`}>
            <p className="text-sm font-semibold leading-snug">{ne ? f.text.ne : f.text.en}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {ne ? "स्रोत" : "Source"}: {f.src}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
        <p className="font-semibold text-slate-800">{ne ? "तपाईंले तिर्नुपर्ने: रु १,२५,०००" : "You are asked to pay: NPR 125,000"}</p>
        <p className="text-xs font-semibold text-red-700">
          {ne ? "कम्तीमा रु १,१५,००० तिर्नु पर्दैन" : "At least NPR 115,000 should not be charged to you"}
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  const t = useT();
  const { lang } = useLang();
  const ne = lang === "ne";
  const [stats, setStats] = useState<{ analyses: number; flags: number } | null>(null);

  useEffect(() => {
    if (!hasBackendConfiguration()) return;
    fetch("/api/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then(setStats)
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* Hero */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-blue-950 via-blue-900 to-blue-700 px-5 py-10 text-white shadow-lift sm:px-10 sm:py-14">
        <svg className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 w-full text-white/[0.06]" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
          <path fill="currentColor" d="M0 200V120L90 70 150 105 250 20 330 90 410 50 500 110 590 40 680 100 770 60 860 120 940 85 1100 140V200Z" />
        </svg>
        <div className="pointer-events-none absolute -right-24 -top-24 -z-10 h-72 w-72 rounded-full bg-blue-400/20 blur-3xl" aria-hidden="true" />
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-blue-50">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              {ne ? "वैदेशिक रोजगार सम्झौता जाँच" : "Foreign employment contract check"}
            </span>
            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl sm:leading-[1.12]">{t(UI.tagline)}</h1>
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
          <ResultPreview ne={ne} />
        </div>
      </section>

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
          <h2 className="section-title">{ne ? "हस्ताक्षरअघि चाहिने सबै कुरा" : "Everything you need before you sign"}</h2>
          <p className="mt-2 text-slate-600">
            {ne ? "एआईले सम्झौताको तथ्य मात्र पढ्छ। रातो झण्डा तोक्ने काम निश्चित नियमले गर्छ, र हरेकको स्रोत देखाइन्छ।" : "The AI only reads the facts. Fixed rules decide the red flags, and each one shows its source."}
          </p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ Icon, title, body }) => (
            <li key={title.en} className="card group p-5 transition-all hover:-translate-y-0.5 hover:shadow-lift">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-900 text-white shadow-card">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-bold leading-snug text-slate-950">{t(title)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{t(body)}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works */}
      <section className="space-y-6">
        <h2 className="section-title">{ne ? "कसरी काम गर्छ" : "How it works"}</h2>
        <ol className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="absolute left-0 right-0 top-6 hidden h-px bg-gradient-to-r from-transparent via-blue-200 to-transparent lg:block" aria-hidden="true" />
          {STEPS.map(({ Icon, title, sub }, i) => (
            <li key={i} className="relative flex gap-4 lg:flex-col lg:gap-3">
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-blue-900 shadow-card ring-2 ring-blue-100">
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
        <ul className="grid gap-4 sm:grid-cols-3">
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
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white/70 px-4 py-3 text-sm text-slate-700">
          <span className="font-medium">
            {ne ? "आफैं परीक्षण गर्न नमूना PDF डाउनलोड गर्नुहोस्:" : "To test the real analysis, download a sample PDF:"}
          </span>
          <div className="flex flex-wrap gap-2">
            {DEMO_CASES.map((c) => (
              <a
                key={c.slug}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-400 hover:bg-blue-50 hover:text-blue-900"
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
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-r from-blue-950 to-blue-800 px-6 py-10 text-center text-white shadow-lift sm:px-10">
        <div className="pointer-events-none absolute -left-16 -bottom-16 -z-10 h-56 w-56 rounded-full bg-accent/25 blur-3xl" aria-hidden="true" />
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
  );
}
