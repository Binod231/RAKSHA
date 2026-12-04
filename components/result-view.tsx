"use client";
import { useState, type ReactNode } from "react";
import type { AnalysisResult, Flag, Verdict } from "@/lib/types";
import { UI, useLang, useT } from "./lang";
import { AgencyLookup } from "./agency-lookup";
import { moneyView } from "@/lib/calc";
import { digits, fmt } from "@/lib/format";
import { SERVICE_CHARGE_CAP_NPR } from "@/lib/sources";

const VERDICT = {
  safe: { ui: UI.verdictSafe, icon: "✓", cls: "bg-emerald-600" },
  risky: { ui: UI.verdictRisky, icon: "!", cls: "bg-amber-500 text-black" },
  do_not_sign: { ui: UI.verdictNo, icon: "✕", cls: "bg-red-700" },
} satisfies Record<Verdict, { ui: { ne: string; en: string }; icon: string; cls: string }>;

const SEV = {
  high: { cls: "border-red-600 bg-red-50", dot: "bg-red-600", ne: "गम्भीर", en: "Serious" },
  medium: { cls: "border-amber-500 bg-amber-50", dot: "bg-amber-500", ne: "सावधानी", en: "Careful" },
  low: { cls: "border-slate-400 bg-slate-50", dot: "bg-slate-400", ne: "जानकारी", en: "Note" },
} as const;

function FlagCard({ f }: { f: Flag }) {
  const t = useT();
  const { lang } = useLang();
  const s = SEV[f.severity];
  return (
    <li className={`rounded-lg border-l-4 p-4 ${s.cls}`}>
      <div className="flex items-start gap-2">
        <span className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${s.dot}`} aria-hidden />
        <div className="min-w-0">
          <p className="text-lg font-semibold leading-snug">
            <span className="mr-2 text-xs font-bold uppercase tracking-wide opacity-70">{s[lang]}</span>
            {t(f.title)}
          </p>
          {f.evidence && (
            <p className="mt-1 text-sm italic text-slate-700">“{f.evidence}”</p>
          )}
          <p className="mt-2 text-base">
            <b>{t(UI.why)}: </b>
            {t(f.why)}
          </p>
          <p className="mt-2 text-base">
            <b>{t(UI.action)}: </b>
            {t(f.action)}
          </p>
          <p className="mt-2 text-xs text-slate-600">
            {t(UI.source)}:{" "}
            <a className="underline" href={f.source.url} target="_blank" rel="noreferrer">
              {f.source.label}
            </a>
          </p>
        </div>
      </div>
    </li>
  );
}

export function ResultView({
  data,
  title,
  actions,
  sample,
}: {
  data: AnalysisResult;
  title?: string;
  actions?: ReactNode;
  sample?: boolean;
}) {
  const t = useT();
  const { lang } = useLang();
  const [copied, setCopied] = useState(false);
  const v = VERDICT[data.verdict];
  const serious = data.flags.filter((f) => f.severity !== "low").length;
  const letter = data.complaint.body[lang];

  return (
    <article className="space-y-8">
      {title && <h1 className="text-2xl font-bold">{title}</h1>}
      {sample && (
        <p className="rounded bg-sky-100 px-3 py-2 text-sm text-sky-900">
          {lang === "ne"
            ? "यो नमूना सम्झौता हो: काल्पनिक व्यक्ति र कम्पनी, वास्तविक सम्झौता होइन।"
            : "This is a synthetic sample contract: invented people and company, not a real contract."}
        </p>
      )}

      <section aria-label="verdict" className={`rounded-xl p-5 text-white ${v.cls}`}>
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/25 text-3xl font-black">
            {v.icon}
          </span>
          <div>
            <p className="text-2xl font-extrabold leading-tight">{t(v.ui)}</p>
            <p className="mt-1 text-base opacity-95" data-testid="impact-line">
              {lang === "ne"
                ? `${digits(serious, lang)} वटा रातो झण्डा भेटियो${data.seconds > 0 ? ` · ${digits(data.seconds, lang)} सेकेन्डमा जाँचियो` : ""}`
                : `${serious} red flag${serious === 1 ? "" : "s"} found${data.seconds > 0 ? ` · checked in ${data.seconds} seconds` : ""}`}
            </p>
          </div>
        </div>
        {data.verdict === "safe" && <p className="mt-3 text-sm opacity-95">{t(UI.verdictSafeNote)}</p>}
      </section>

      <p className="text-lg leading-relaxed">{t(data.terms.summary)}</p>

      <MoneyCard data={data} />
      <PromiseTable data={data} />

      {actions}

      {data.flags.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-bold">{t(UI.redFlags)}</h2>
          <ul className="space-y-3">
            {data.flags.map((f) => (
              <FlagCard key={f.id} f={f} />
            ))}
          </ul>
        </section>
      )}

      {data.terms.reading?.english && (
        <details className="rounded-lg border bg-white p-3" data-testid="translation">
          <summary className="cursor-pointer font-bold">
            {lang === "ne" ? `अंग्रेजी अनुवाद हेर्नुहोस् (${data.terms.reading.from} बाट)` : `See the English translation (from ${data.terms.reading.from})`}
          </summary>
          <p className="mt-2 text-sm text-slate-600">
            {lang === "ne"
              ? `मेसिन अनुवाद, ${data.terms.reading.readers.join(" र ")} द्वारा। भरपर्दो व्यक्तिलाई मूल कागजसँग दाँजेर हेर्न लगाउनुहोस्।`
              : `Machine translation by ${data.terms.reading.readers.join(" and ")}. Ask someone you trust to compare it with the original.`}
          </p>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-relaxed">{data.terms.reading.english}</pre>
        </details>
      )}

      <section>
        <h2 className="mb-3 text-xl font-bold">{t(UI.terms)}</h2>
        <dl className="divide-y rounded-lg border bg-white">
          {data.terms.key_terms.map((k, i) => (
            <div key={i} className="grid gap-1 p-3 sm:grid-cols-3">
              <dt className="font-semibold text-slate-700">{t(k.label)}</dt>
              <dd className="sm:col-span-2">
                {t(k.value)}
                {k.quote && <span className="mt-1 block text-sm italic text-slate-500">“{k.quote}”</span>}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">{t(UI.agency)}</h2>
        {data.agency.skipped ? (
          <div className="space-y-2">
            <p className="text-sm text-slate-700">
              {lang === "ne"
                ? "नमूना सम्झौतामा वास्तविक एजेन्सीको नाम राखिएको छैन। आफ्नो सम्झौता जाँच्दा रक्षाले एजेन्सीलाई विभागको दर्ता सूचीसँग मिलाउँछ। तल कुनै पनि एजेन्सी आफैं खोज्नुहोस्: यो वास्तविक डाटा हो।"
                : "The sample contract does not name a real agency. When you check your own contract, Raksha matches the agency against DoFE's register. Search any agency yourself below: this is real data."}
            </p>
            <AgencyLookup />
          </div>
        ) : (
          <div className="rounded-lg border bg-white p-3">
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
                <p>
                  <b>{data.agency.matched.name}</b> · {data.agency.matched.licence_no}
                  {data.agency.matched.district ? ` · ${data.agency.matched.district}` : ""} ·{" "}
                  <span className={`rounded px-2 py-0.5 text-sm font-bold text-white ${data.agency.result === "active" ? "bg-emerald-600" : data.agency.result === "inactive" || data.agency.result === "expired" ? "bg-amber-600" : "bg-red-700"}`}>
                    {data.agency.result.toUpperCase()}
                  </span>
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {lang === "ne"
                    ? `स्रोत: वैदेशिक रोजगार विभागको दर्ता सूची (${data.agency.live ? `जाँच गर्दाको बेला प्रत्यक्ष, ${digits(data.agency.snapshot_date ?? "", lang)}` : `${digits(data.agency.snapshot_date ?? "", lang)} को प्रति`})। ${data.agency.by === "licence_no" ? "इजाजत नम्बरले मिलाइएको।" : "नामले मिलाइएको: यकिन गर्न नम्बर जाँच्नुहोस्।"} कुनै रकम तिर्नुअघि dofe.gov.np मा फेरि जाँच्नुहोस्।`
                    : `Source: DoFE register (${data.agency.live ? `checked live on ${data.agency.snapshot_date}` : `copy of ${data.agency.snapshot_date}`}). ${data.agency.by === "licence_no" ? "Matched by licence number." : "Matched by name: check the number to be sure."} Check dofe.gov.np again before paying anything.`}
                </p>
              </>
            )}
            {data.agency.result !== "not_given" && (
              <a className="mt-1 inline-block text-sm underline" href="https://foreignjob.dofe.gov.np/Home/RecruitmentAgency" target="_blank" rel="noreferrer">
                foreignjob.dofe.gov.np
              </a>
            )}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">{t(UI.questions)}</h2>
        <ol className="list-decimal space-y-2 pl-6 text-lg">
          {data.questions.map((q, i) => (
            <li key={i}>{t(q)}</li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">{t(UI.complaint)}</h2>
        <p className="mb-2 font-semibold">{t(data.complaint.subject)}</p>
        <pre className="whitespace-pre-wrap rounded-lg border bg-white p-4 font-sans text-base leading-relaxed">{letter}</pre>
        <div className="mt-2 flex gap-2 print:hidden">
          <button
            className="rounded bg-slate-800 px-4 py-2 text-white"
            onClick={() => {
              navigator.clipboard?.writeText(`${t(data.complaint.subject)}\n\n${letter}`);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? t(UI.copied) : t(UI.copy)}
          </button>
          <button className="rounded border border-slate-800 px-4 py-2" onClick={() => window.print()}>
            {t(UI.print)}
          </button>
        </div>

        <h3 className="mb-2 mt-6 text-lg font-bold">{t(UI.offices)}</h3>
        <ul className="space-y-2">
          {data.complaint.offices.map((o, i) => (
            <li key={i} className="rounded-lg border bg-white p-3">
              <p className="font-semibold">
                {t(o.name)} <span className="font-normal text-slate-600">· {o.contact}</span>
              </p>
              <p className="text-sm text-slate-700">{t(o.note)}</p>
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
    <section className="rounded-xl border-2 border-slate-800 bg-white p-4" data-testid="money-card">
      <h2 className="mb-2 text-xl font-bold">{t({ ne: "पैसाको हिसाब", en: "The money" })}</h2>
      <ul className="space-y-2">
        {m.feesAskedNpr > 0 && (
          <li>
            {lang === "ne" ? (
              <>तपाईंले तिर्नुपर्ने: <b>रु {fmt(m.feesAskedNpr, lang)}</b>
                {m.freeVisaCountry && (
                  <>। नीति अनुसार सेवा शुल्क बढीमा रु {fmt(SERVICE_CHARGE_CAP_NPR, lang)} हो र भिसा/टिकट रोजगारदाताले तिर्छ।{" "}
                    {m.mustNotPayNpr > 0 && <b className="text-red-700">कम्तीमा रु {fmt(m.mustNotPayNpr, lang)} तिर्नु पर्दैन।</b>}</>
                )}</>
            ) : (
              <>You are asked to pay: <b>NPR {fmt(m.feesAskedNpr, lang)}</b>
                {m.freeVisaCountry && (
                  <>. Under the policy the service charge is at most NPR {fmt(SERVICE_CHARGE_CAP_NPR, lang)} and the employer pays the visa and ticket.{" "}
                    {m.mustNotPayNpr > 0 && <b className="text-red-700">At least NPR {fmt(m.mustNotPayNpr, lang)} of this should not be charged to you.</b>}</>
                )}</>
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
              <>मासिक तलब {digits(m.wage.amount, lang)} {cur}, कटौती {digits(m.monthlyDeduction, lang)} {cur}
                {m.deductionMonths ? ` (${digits(m.deductionMonths, lang)} महिना)` : ""}: हातमा आउने <b>{digits(m.takeHome, lang)} {cur}</b>
                {m.totalDeducted ? `। जम्मा कटौती ${digits(m.totalDeducted, lang)} ${cur}।` : ""}</>
            ) : (
              <>Monthly wage {m.wage.amount} {cur}, deduction {m.monthlyDeduction} {cur}
                {m.deductionMonths ? ` for ${m.deductionMonths} months` : ""}: take-home <b>{m.takeHome} {cur}</b>
                {m.totalDeducted ? `. Total deducted ${m.totalDeducted} ${cur}.` : "."}</>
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
  if (p.wage) rows.push([t({ ne: "मासिक तलब", en: "Monthly wage" }), `${p.wage.amount} ${p.wage.currency}`, x.monthly_wage.amount != null ? `${x.monthly_wage.amount} ${x.monthly_wage.currency ?? ""}` : "?", diffLabel("PROMISE_WAGE")]);
  if (p.fee_npr != null) rows.push([t({ ne: "तपाईंले तिर्ने शुल्क", en: "Fees you pay" }), `NPR ${p.fee_npr}`, `NPR ${x.worker_fees.filter((f) => !f.currency || /npr|rs|रु/i.test(f.currency)).reduce((s, f) => s + (f.amount ?? 0), 0)}`, diffLabel("PROMISE_FEE")]);
  if (p.hours_per_day != null) rows.push([t({ ne: "दैनिक घण्टा", en: "Hours per day" }), String(p.hours_per_day), x.hours_per_day != null ? String(x.hours_per_day) : "?", diffLabel("PROMISE_HOURS")]);
  if (p.contract_months != null) rows.push([t({ ne: "अवधि (महिना)", en: "Length (months)" }), String(p.contract_months), x.contract_months != null ? String(x.contract_months) : "?", diffLabel("PROMISE_DURATION")]);
  if (!rows.length) return null;
  return (
    <section data-testid="promise-table">
      <h2 className="mb-3 text-xl font-bold">{t({ ne: "भनिएको कुरा र सम्झौता", en: "What you were told vs the contract" })}</h2>
      <div className="overflow-hidden rounded-lg border bg-white">
        <div className="grid grid-cols-3 bg-slate-100 p-2 text-sm font-bold">
          <span />
          <span>{t({ ne: "भनिएको", en: "Told" })}</span>
          <span>{t({ ne: "सम्झौतामा", en: "In contract" })}</span>
        </div>
        {rows.map(([label, told, got, bad], i) => (
          <div key={i} className={`grid grid-cols-3 gap-1 border-t p-2 ${bad ? "bg-red-50 font-semibold text-red-900" : ""}`}>
            <span>{label}</span>
            <span>{digits(told, lang)}</span>
            <span>{digits(got, lang)} {bad ? "✕" : "✓"}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
