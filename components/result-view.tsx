"use client";
import { useState, type ReactNode } from "react";
import type { AnalysisResult, Flag, Verdict } from "@/lib/types";
import { UI, useLang, useT } from "./lang";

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
            ? "यो नमूना सम्झौता हो: काल्पनिक व्यक्ति र एजेन्सी, वास्तविक सम्झौता होइन।"
            : "This is a synthetic sample: invented people and agencies, not a real contract."}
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
                ? `${serious} वटा रातो झण्डा भेटियो${data.seconds > 0 ? ` · ${data.seconds} सेकेन्डमा जाँचियो` : ""}`
                : `${serious} red flag${serious === 1 ? "" : "s"} found${data.seconds > 0 ? ` · checked in ${data.seconds} seconds` : ""}`}
            </p>
          </div>
        </div>
        {data.verdict === "safe" && <p className="mt-3 text-sm opacity-95">{t(UI.verdictSafeNote)}</p>}
      </section>

      <p className="text-lg leading-relaxed">{t(data.terms.summary)}</p>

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
        <h2 className="mb-3 text-xl font-bold">
          {t(UI.agency)} <span className="ml-2 rounded bg-slate-200 px-2 py-0.5 text-xs font-medium">{t(UI.sampleData)}</span>
        </h2>
        <p className="rounded-lg border bg-white p-3">
          {data.agency.result === "not_given" &&
            (lang === "ne" ? "सम्झौतामा एजेन्सीको नाम भेटिएन।" : "No agency name found in the document.")}
          {data.agency.result === "not_found" &&
            (lang === "ne"
              ? `“${data.agency.queried}” नमूना सूचीमा भेटिएन। वास्तविक इजाजतपत्र dofe.gov.np मा जाँच्नुहोस्।`
              : `“${data.agency.queried}” is not in the sample list. Check the real licence on dofe.gov.np.`)}
          {data.agency.matched && (
            <>
              <b>{data.agency.matched.name}</b> · {data.agency.matched.licence_no} · <b>{data.agency.result.toUpperCase()}</b>
              <span className="mt-1 block text-sm text-slate-600">
                {lang === "ne"
                  ? "यो काल्पनिक नमूना सूची हो; वास्तविक सूची होइन।"
                  : "This is an invented sample list, not real licence data."}
              </span>
            </>
          )}
        </p>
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
