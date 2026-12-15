"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AnalysisResult, Flag, Verdict } from "@/lib/types";
import { UI, useLang, useT } from "./lang";
import { AgencyLookup } from "./agency-lookup";
import { EmbassyHelp } from "./embassy-help";
import { destinationOf } from "@/lib/destinations";
import { moneyView } from "@/lib/calc";
import { digits, fmt } from "@/lib/format";
import { SERVICE_CHARGE_CAP_NPR } from "@/lib/sources";
import { flagSpeech, resultSpeech, shareText, verdictLine } from "@/lib/speak";
import { ListenButton } from "./listen-button";
import { DisplayBar, useDisplay } from "./display";
import { ShareButtons } from "./share-buttons";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CheckIcon,
  CopyIcon,
  PrinterIcon,
  ShieldAlertIcon,
  XCircleIcon,
  XIcon,
} from "./icons";

const VERDICT = {
  safe: {
    ui: UI.verdictSafe,
    Icon: CheckCircleIcon,
    cls: "border-emerald-700 bg-emerald-700 text-white",
    badge: "bg-white/15 text-white",
  },
  risky: {
    ui: UI.verdictRisky,
    Icon: AlertTriangleIcon,
    cls: "border-amber-500 bg-amber-500 text-slate-950",
    badge: "bg-slate-950/10 text-slate-950",
  },
  do_not_sign: {
    ui: UI.verdictNo,
    Icon: XCircleIcon,
    cls: "border-red-800 bg-red-800 text-white",
    badge: "bg-white/15 text-white",
  },
} satisfies Record<Verdict, { ui: { ne: string; en: string }; Icon: typeof CheckCircleIcon; cls: string; badge: string }>;

const SEV = {
  high: {
    cls: "border-l-red-600 border-red-200/80 bg-red-50/70",
    pill: "bg-red-100 text-red-900 border-red-200",
    ne: "गम्भीर",
    en: "Serious",
  },
  medium: {
    cls: "border-l-amber-500 border-amber-200/80 bg-amber-50/70",
    pill: "bg-amber-100 text-amber-900 border-amber-200",
    ne: "सावधानी",
    en: "Careful",
  },
  low: {
    cls: "border-l-slate-400 border-slate-200 bg-slate-50",
    pill: "bg-slate-200 text-slate-800 border-slate-300",
    ne: "जानकारी",
    en: "Note",
  },
} as const;

function FlagCard({ f, open }: { f: Flag; open: boolean }) {
  const t = useT();
  const { lang } = useLang();
  const { simple } = useDisplay();
  const s = SEV[f.severity];
  return (
    <li className={`rounded-xl border border-l-4 ${s.cls}`}>
      <details open={open || simple} className="group">
        <summary className="flex cursor-pointer list-none items-start gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-md border px-2 py-0.5 text-xs font-bold uppercase tracking-wide ${s.pill}`}>{s[lang]}</span>
              <h3 className="text-lg font-bold leading-snug text-slate-950">{t(f.title)}</h3>
            </div>
            {f.evidence && !simple && (
              <blockquote className="rounded-lg border border-slate-200/70 bg-white/80 px-3 py-2 text-sm italic text-slate-700">
                “{f.evidence}”
              </blockquote>
            )}
          </div>
          <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/80 text-slate-600 ring-1 ring-slate-200 transition-transform group-open:rotate-180" aria-hidden="true">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
          <span className="sr-only">{lang === "ne" ? "विवरण खोल्नुहोस् वा बन्द गर्नुहोस्" : "Show or hide details"}</span>
        </summary>
        <div className="space-y-2.5 border-t border-black/5 px-4 pb-4 pt-3 sm:px-5 sm:pb-5">
          {!simple && (
            <p className="text-base text-slate-800">
              <span className="font-bold text-slate-950">{t(UI.why)}: </span>
              {t(f.why)}
            </p>
          )}
          <p className="text-base text-slate-800">
            <span className="font-bold text-slate-950">{t(UI.action)}: </span>
            {t(f.action)}
          </p>
          <div className="print:hidden">
            <ListenButton id={`flag-${f.id}`} text={flagSpeech(f, lang)} quiet />
          </div>
          {!simple && <p className="pt-1 text-xs font-medium text-slate-600">
            {t(UI.source)}:{" "}
            <a className="text-blue-800 underline underline-offset-2 hover:text-blue-950" href={f.source.url} target="_blank" rel="noreferrer">
              {f.source.label}
            </a>
          </p>}
        </div>
      </details>
    </li>
  );
}

export function ResultView({
  data,
  title,
  actions,
  sample,
  shareUrl,
}: {
  data: AnalysisResult;
  title?: string;
  actions?: ReactNode;
  sample?: boolean;
  shareUrl?: string | null;
}) {
  const { simple } = useDisplay();
  const t = useT();
  const { lang } = useLang();
  const [copied, setCopied] = useState(false);
  const v = VERDICT[data.verdict];
  const VerdictIcon = v.Icon;
  const verdictHead = useRef<HTMLHeadingElement>(null);
  // Move the screen reader to the verdict when a result appears, so it is read out without hunting for it.
  useEffect(() => {
    verdictHead.current?.focus({ preventScroll: false });
  }, []);
  const letter = data.complaint.body[lang];

  return (
    <article className="space-y-8">
      <DisplayBar showSimple />
      {title && <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">{title}</h1>}
      {sample && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-300 border-l-4 border-l-blue-900 bg-white px-4 py-2.5 text-sm font-medium text-slate-900">
          <ShieldAlertIcon className="h-4 w-4 shrink-0 text-blue-800" />
          <span>
            {lang === "ne"
              ? "यो नमूना सम्झौता हो: काल्पनिक व्यक्ति र कम्पनी, वास्तविक सम्झौता होइन।"
              : "This is a synthetic sample contract: invented people and company, not a real contract."}
          </span>
        </div>
      )}

      <section aria-labelledby="verdict-head" className={`rounded-3xl border p-6 shadow-md sm:p-8 ${v.cls}`}>
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <span className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl ${v.badge}`}>
            <VerdictIcon className="h-16 w-16" />
          </span>
          <div>
            <h2
              id="verdict-head"
              ref={verdictHead}
              tabIndex={-1}
              aria-describedby="verdict-line"
              className="text-3xl font-extrabold leading-tight outline-offset-4 sm:text-4xl"
            >
              {t(v.ui)}
            </h2>
            <p id="verdict-line" className="mt-2 text-lg font-semibold opacity-95 sm:text-xl" data-testid="impact-line">
              {verdictLine(data, lang)}
              {data.seconds > 0 && (
                <span className="block text-sm font-medium opacity-90">
                  {lang === "ne" ? `${digits(data.seconds, lang)} सेकेन्डमा जाँचियो` : `Checked in ${data.seconds} seconds`}
                </span>
              )}
            </p>
          </div>
        </div>
        {data.verdict === "safe" && <p className="mt-4 text-base opacity-95">{t(UI.verdictSafeNote)}</p>}
      </section>
      <div className="-mt-4 print:hidden" data-testid="listen-verdict">
        <ListenButton id="verdict" text={resultSpeech(data, lang)} size="lg" />
      </div>
      <ShareButtons text={shareText(data, lang)} url={shareUrl} />

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <p className="text-base leading-relaxed text-slate-800 sm:text-lg">{t(data.terms.summary)}</p>
      </div>

      <MoneyCard data={data} />
      <PromiseTable data={data} />

      {actions}

      {data.flags.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold tracking-tight text-slate-950">{t(UI.redFlags)}</h2>
            <div className="flex flex-wrap gap-1.5 text-xs font-bold" data-testid="flag-counts">
              {(["high", "medium", "low"] as const).map((sev) => {
                const n = data.flags.filter((f) => f.severity === sev).length;
                if (!n) return null;
                return (
                  <span key={sev} className={`rounded-full border px-2.5 py-1 ${SEV[sev].pill}`}>
                    {digits(n, lang)} {SEV[sev][lang]}
                  </span>
                );
              })}
            </div>
          </div>
          <ul className="space-y-3">
            {data.flags.map((f, i) => (
              <FlagCard key={f.id} f={f} open={i < 2} />
            ))}
          </ul>
          <p className="text-xs text-slate-600">
            {lang === "ne" ? "कारण र के गर्ने हेर्न हरेक झण्डामा थिच्नुहोस्।" : "Tap a flag to see why it matters and what to do."}
          </p>
        </section>
      )}

      {data.terms.reading?.english && !simple && (
        <details className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs" data-testid="translation">
          <summary className="cursor-pointer font-bold text-slate-900">
            {lang === "ne"
              ? `अंग्रेजी अनुवाद हेर्नुहोस् (${data.terms.reading.from} बाट)`
              : `See the English translation (from ${data.terms.reading.from})`}
          </summary>
          <p className="mt-2 text-sm text-slate-600">
            {lang === "ne"
              ? `मेसिन अनुवाद, ${data.terms.reading.readers.join(" र ")} द्वारा। भरपर्दो व्यक्तिलाई मूल कागजसँग दाँजेर हेर्न लगाउनुहोस्।`
              : `Machine translation by ${data.terms.reading.readers.join(" and ")}. Ask someone you trust to compare it with the original.`}
          </p>
          <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 font-sans text-sm leading-relaxed text-slate-800">
            {data.terms.reading.english}
          </pre>
        </details>
      )}

      {!simple && (
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-tight text-slate-950">{t(UI.terms)}</h2>
        <dl className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-2xs">
          {data.terms.key_terms.map((k, i) => (
            <div key={i} className="grid gap-1.5 p-4 sm:grid-cols-3">
              <dt className="text-sm font-bold text-slate-600">{t(k.label)}</dt>
              <dd className="text-base text-slate-900 sm:col-span-2">
                {t(k.value)}
                {k.quote && <span className="mt-1 block text-sm italic text-slate-500">“{k.quote}”</span>}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-tight text-slate-950">{t(UI.agency)}</h2>
        {data.agency.skipped ? (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <p className="text-sm text-slate-700">
              {lang === "ne"
                ? "नमूना सम्झौतामा वास्तविक एजेन्सीको नाम राखिएको छैन। आफ्नो सम्झौता जाँच्दा रक्षाले एजेन्सीलाई विभागको दर्ता सूचीसँग मिलाउँछ। तल कुनै पनि एजेन्सी आफैं खोज्नुहोस्: यो वास्तविक डाटा हो।"
                : "The sample contract does not name a real agency. When you check your own contract, Raksha matches the agency against DoFE's register. Search any agency yourself below: this is real data."}
            </p>
            <AgencyLookup />
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            {data.agency.result === "not_given" &&
              (lang === "ne" ? "सम्झौतामा एजेन्सीको नाम भेटिएन।" : "No agency name found in the document.")}
            {data.agency.result === "not_found" && (
              <p>
                {lang === "ne"
                  ? `“${data.agency.queried ?? data.agency.queried_licence_no}” विभागको दर्ता सूचीमा भेटिएन। इजाजत नम्बरले dofe.gov.np मा जाँच्नुहोस्।`
                  : `“${data.agency.queried ?? data.agency.queried_licence_no}” was not found in the DoFE register. Check the licence number on dofe.gov.np.`}
              </p>
            )}
            {data.agency.matched && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <b className="text-lg text-slate-950">{data.agency.matched.name}</b>
                  <span className="text-sm text-slate-600">
                    · {data.agency.matched.licence_no}
                    {data.agency.matched.district ? ` · ${data.agency.matched.district}` : ""}
                  </span>
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-xs font-bold text-white ${
                      data.agency.result === "active"
                        ? "bg-emerald-600"
                        : data.agency.result === "inactive" || data.agency.result === "expired"
                          ? "bg-amber-600"
                          : "bg-red-700"
                    }`}
                  >
                    {data.agency.result.toUpperCase()}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  {lang === "ne"
                    ? `स्रोत: वैदेशिक रोजगार विभागको दर्ता सूची (${data.agency.live ? `जाँच गर्दाको बेला प्रत्यक्ष, ${digits(data.agency.snapshot_date ?? "", lang)}` : `${digits(data.agency.snapshot_date ?? "", lang)} को प्रति`})। ${data.agency.by === "licence_no" ? "इजाजत नम्बरले मिलाइएको।" : "नामले मिलाइएको: यकिन गर्न नम्बर जाँच्नुहोस्।"} कुनै रकम तिर्नुअघि dofe.gov.np मा फेरि जाँच्नुहोस्।`
                    : `Source: DoFE register (${data.agency.live ? `checked live on ${data.agency.snapshot_date}` : `copy of ${data.agency.snapshot_date}`}). ${data.agency.by === "licence_no" ? "Matched by licence number." : "Matched by name: check the number to be sure."} Check dofe.gov.np again before paying anything.`}
                </p>
              </>
            )}
            {data.agency.result !== "not_given" && (
              <a
                className="mt-2 inline-block text-sm font-semibold text-blue-800 underline underline-offset-2"
                href="https://foreignjob.dofe.gov.np/Home/RecruitmentAgency"
                target="_blank"
                rel="noreferrer"
              >
                foreignjob.dofe.gov.np
              </a>
            )}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-tight text-slate-950">{t(UI.questions)}</h2>
        <ol className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          {data.questions.map((q, i) => (
            <li key={i} className="flex items-start gap-3 text-base text-slate-800 sm:text-lg">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-900">
                {digits(i + 1, lang)}
              </span>
              <span>{t(q)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-tight text-slate-950">{t(UI.complaint)}</h2>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="mb-3 font-bold text-slate-950">{t(data.complaint.subject)}</p>
          <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/70 p-4 font-sans text-base leading-relaxed text-slate-800">
            {letter}
          </pre>
          <div className="mt-4 flex flex-wrap gap-2.5 print:hidden">
            <button
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-slate-800"
              onClick={() => {
                navigator.clipboard?.writeText(`${t(data.complaint.subject)}\n\n${letter}`);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              <CopyIcon className="h-4 w-4" />
              <span>{copied ? t(UI.copied) : t(UI.copy)}</span>
            </button>
            <button
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              onClick={() => window.print()}
            >
              <PrinterIcon className="h-4 w-4" />
              <span>{t(UI.print)}</span>
            </button>
          </div>
        </div>

        <h3 className="pt-2 text-lg font-bold text-slate-950">{t(UI.offices)}</h3>
        {data.terms.destination_country !== "Other" && data.terms.destination_country !== "Unknown" && (
          <EmbassyHelp
            country={data.terms.destination_country}
            countryName={lang === "ne" ? destinationOf(data.terms.destination_country).ne : data.terms.destination_country}
          />
        )}
        <ul className="grid gap-3 sm:grid-cols-2">
          {data.complaint.offices.map((o, i) => (
            <li key={i} className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="font-bold text-slate-950">{t(o.name)}</p>
              <p className="mt-0.5 text-sm font-medium text-blue-900">{o.contact}</p>
              <p className="mt-1.5 text-sm text-slate-600">{t(o.note)}</p>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}

function MoneyCard({ data }: { data: AnalysisResult }) {
  const t = useT();
  const { lang } = useLang();
  const m = moneyView(data.terms);
  if (!m.feesAskedNpr && m.takeHome == null) return null;
  const cur = m.wage?.currency ?? "";
  return (
    <section className="rounded-2xl border-2 border-slate-800 bg-white p-5 shadow-xs" data-testid="money-card">
      <h2 className="mb-3 text-xl font-extrabold tracking-tight text-slate-950">
        {t({ ne: "पैसाको हिसाब", en: "The money" })}
      </h2>
      <ul className="space-y-2.5 text-slate-800">
        {m.feesAskedNpr > 0 && (
          <li>
            {lang === "ne" ? (
              <>
                तपाईंले तिर्नुपर्ने: <b className="text-slate-950">रु {fmt(m.feesAskedNpr, lang)}</b>
                {m.freeVisaCountry && (
                  <>
                    । नीति अनुसार सेवा शुल्क बढीमा रु {fmt(SERVICE_CHARGE_CAP_NPR, lang)} हो र भिसा/टिकट रोजगारदाताले तिर्छ।{" "}
                    {m.mustNotPayNpr > 0 && (
                      <b className="text-red-700">कम्तीमा रु {fmt(m.mustNotPayNpr, lang)} तिर्नु पर्दैन।</b>
                    )}
                  </>
                )}
              </>
            ) : (
              <>
                You are asked to pay: <b className="text-slate-950">NPR {fmt(m.feesAskedNpr, lang)}</b>
                {m.freeVisaCountry && (
                  <>
                    . Under the policy the service charge is at most NPR {fmt(SERVICE_CHARGE_CAP_NPR, lang)} and the employer pays the visa and ticket.{" "}
                    {m.mustNotPayNpr > 0 && (
                      <b className="text-red-700">At least NPR {fmt(m.mustNotPayNpr, lang)} of this should not be charged to you.</b>
                    )}
                  </>
                )}
              </>
            )}
          </li>
        )}
        {m.otherCurrencyFees && (
          <li className="text-sm text-slate-600">
            {t({ ne: "अर्को मुद्रामा लेखिएका शुल्क यहाँ जोडिएका छैनन्।", en: "Fees written in other currencies are not added here." })}
          </li>
        )}
        {m.wage && m.takeHome != null && m.monthlyDeduction != null && (
          <li>
            {lang === "ne" ? (
              <>
                मासिक तलब {digits(m.wage.amount, lang)} {cur}, कटौती {digits(m.monthlyDeduction, lang)} {cur}
                {m.deductionMonths ? ` (${digits(m.deductionMonths, lang)} महिना)` : ""}: हातमा आउने{" "}
                <b className="text-slate-950">
                  {digits(m.takeHome, lang)} {cur}
                </b>
                {m.totalDeducted ? `। जम्मा कटौती ${digits(m.totalDeducted, lang)} ${cur}।` : ""}
              </>
            ) : (
              <>
                Monthly wage {m.wage.amount} {cur}, deduction {m.monthlyDeduction} {cur}
                {m.deductionMonths ? ` for ${m.deductionMonths} months` : ""}: take-home{" "}
                <b className="text-slate-950">
                  {m.takeHome} {cur}
                </b>
                {m.totalDeducted ? `. Total deducted ${m.totalDeducted} ${cur}.` : "."}
              </>
            )}
          </li>
        )}
      </ul>
    </section>
  );
}

function PromiseTable({ data }: { data: AnalysisResult }) {
  const t = useT();
  const { lang } = useLang();
  const p = data.promise;
  if (!p) return null;
  const x = data.terms;
  const rows: [string, string, string, boolean][] = [];
  const diffLabel = (flagId: string) => data.flags.some((f) => f.id === flagId);
  if (p.job) rows.push([t({ ne: "काम", en: "Job" }), p.job, x.job_title ?? "?", diffLabel("PROMISE_JOB")]);
  if (p.wage)
    rows.push([
      t({ ne: "मासिक तलब", en: "Monthly wage" }),
      `${p.wage.amount} ${p.wage.currency}`,
      x.monthly_wage.amount != null ? `${x.monthly_wage.amount} ${x.monthly_wage.currency ?? ""}` : "?",
      diffLabel("PROMISE_WAGE"),
    ]);
  if (p.fee_npr != null)
    rows.push([
      t({ ne: "तपाईंले तिर्ने शुल्क", en: "Fees you pay" }),
      `NPR ${p.fee_npr}`,
      `NPR ${x.worker_fees.filter((f) => !f.currency || /npr|rs|रु/i.test(f.currency)).reduce((s, f) => s + (f.amount ?? 0), 0)}`,
      diffLabel("PROMISE_FEE"),
    ]);
  if (p.hours_per_day != null)
    rows.push([
      t({ ne: "दैनिक घण्टा", en: "Hours per day" }),
      String(p.hours_per_day),
      x.hours_per_day != null ? String(x.hours_per_day) : "?",
      diffLabel("PROMISE_HOURS"),
    ]);
  if (p.contract_months != null)
    rows.push([
      t({ ne: "अवधि (महिना)", en: "Length (months)" }),
      String(p.contract_months),
      x.contract_months != null ? String(x.contract_months) : "?",
      diffLabel("PROMISE_DURATION"),
    ]);
  if (!rows.length) return null;
  return (
    <section className="space-y-3" data-testid="promise-table">
      <h2 className="text-xl font-extrabold tracking-tight text-slate-950">
        {t({ ne: "भनिएको कुरा र सम्झौता", en: "What you were told vs the contract" })}
      </h2>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="grid grid-cols-3 bg-slate-100 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-600">
          <span />
          <span>{t({ ne: "भनिएको", en: "Told" })}</span>
          <span>{t({ ne: "सम्झौतामा", en: "In contract" })}</span>
        </div>
        {rows.map(([label, told, got, bad], i) => (
          <div
            key={i}
            className={`grid grid-cols-3 items-center gap-2 border-t border-slate-200 px-4 py-3 text-sm sm:text-base ${
              bad ? "bg-red-50/80 font-semibold text-red-900" : "text-slate-800"
            }`}
          >
            <span className="font-semibold text-slate-700">{label}</span>
            <span>{digits(told, lang)}</span>
            <span className="inline-flex items-center gap-1.5">
              <span>{digits(got, lang)}</span>
              {bad ? (
                <XIcon className="h-4 w-4 shrink-0 text-red-700" />
              ) : (
                <CheckIcon className="h-4 w-4 shrink-0 text-emerald-600" />
              )}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
