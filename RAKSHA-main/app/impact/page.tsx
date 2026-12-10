"use client";
import { useEffect, useState } from "react";
import { digits } from "@/lib/format";
import { useLang } from "@/components/lang";

type Stats = {
  analyses: number;
  flags: number;
  verdicts: Record<string, number>;
  top: { id: string; n: number }[];
  avgSeconds: number | null;
};

const NAMES: Record<string, { ne: string; en: string }> = {
  FEE_VISA_TICKET: { ne: "भिसा/टिकटको खर्च श्रमिकसँग", en: "Worker charged for visa or ticket" },
  FEE_OVER_CAP: { ne: "सेवा शुल्क सीमाभन्दा बढी", en: "Service charge above the cap" },
  FEE_OTHER: { ne: "अन्य शुल्क / धरौटी", en: "Other fees or deposit" },
  PASSPORT_RETAINED: { ne: "पासपोर्ट रोजगारदाताले राख्ने", en: "Employer keeps the passport" },
  SALARY_DEDUCTIONS: { ne: "तलबबाट कटौती", en: "Salary deductions" },
  AGENCY_STATUS: { ne: "एजेन्सीको अवस्था", en: "Agency status" },
  AGENCY_UNVERIFIED: { ne: "एजेन्सी दर्ता सूचीमा भेटिएन", en: "Agency not in register" },
  HOURS: { ne: "लामो कामको समय", en: "Long working hours" },
  HOUSING: { ne: "बसोबास अस्पष्ट", en: "Housing unclear" },
  RETURN_TICKET: { ne: "फिर्ती टिकट", en: "Return ticket" },
  TERMINATION: { ne: "निकाल्ने / छाड्दा जरिबाना", en: "Termination or exit penalty" },
  WAGE_UNCLEAR: { ne: "तलब अस्पष्ट", en: "Wage unclear" },
  OVERTIME_UNPAID: { ne: "ओभरटाइम भुक्तानी छैन", en: "Overtime not paid" },
  NO_AGENCY: { ne: "एजेन्सीको नाम छैन", en: "No agency named" },
  PROMISE_WAGE: { ne: "तलब वाचा भन्दा कम", en: "Wage lower than promised" },
  PROMISE_JOB: { ne: "काम वाचा भन्दा फरक", en: "Job differs from promise" },
  PROMISE_FEE: { ne: "शुल्क भनिएको भन्दा बढी", en: "Fees higher than told" },
  PROMISE_HOURS: { ne: "समय वाचा भन्दा बढी", en: "Hours longer than promised" },
  PROMISE_DURATION: { ne: "अवधि फरक", en: "Length differs from promise" },
};

export default function Impact() {
  const { lang } = useLang();
  const [s, setS] = useState<Stats | null | undefined>(undefined);
  useEffect(() => {
    fetch("/api/stats").then((r) => (r.ok ? r.json() : null)).then(setS).catch(() => setS(null));
  }, []);
  const en = lang === "en";
  if (s === undefined) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
        {en ? "Loading..." : "लोड हुँदैछ..."}
      </div>
    );
  }
  if (!s) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-xs">
        {en ? "Numbers are not available right now." : "तथ्यांक अहिले उपलब्ध छैन।"}
      </div>
    );
  }
  const max = Math.max(1, ...s.top.map((x) => x.n));
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
          {en ? "Impact so far" : "अहिलेसम्मको प्रभाव"}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {en
            ? "Totals across every contract checked on this site. Only counts are shown: no files, names or contract text. Includes our own tests."
            : "यो साइटमा जाँचिएका सबै सम्झौताको जोड। गन्ती मात्र देखाइन्छ: फाइल, नाम वा सम्झौताको पाठ होइन। हाम्रै परीक्षण पनि समावेश छन्।"}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3.5 sm:grid-cols-4" data-testid="impact-stats">
        {[
          [en ? "Contracts checked" : "जाँचिएका सम्झौता", digits(s.analyses, lang)],
          [en ? "Red flags found" : "रातो झण्डा", digits(s.flags, lang)],
          [en ? "“Do not sign”" : "“हस्ताक्षर नगर्नुहोस्”", digits(s.verdicts.do_not_sign ?? 0, lang)],
          [en ? "Avg. seconds" : "औसत सेकेन्ड", s.avgSeconds != null ? digits(s.avgSeconds, lang) : "-"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-2xs">
            <dd className="text-3xl font-extrabold tabular-nums text-blue-950">{v}</dd>
            <dt className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{k}</dt>
          </div>
        ))}
      </dl>

      {s.top.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
          <h2 className="mb-4 text-xl font-extrabold tracking-tight text-slate-950">
            {en ? "Most common red flags" : "सबैभन्दा धेरै भेटिएका रातो झण्डा"}
          </h2>
          <ul className="space-y-3.5">
            {s.top.map((x) => (
              <li key={x.id}>
                <div className="mb-1 flex justify-between text-sm font-medium text-slate-800">
                  <span>{NAMES[x.id]?.[lang] ?? x.id}</span>
                  <b className="tabular-nums text-slate-950">{digits(x.n, lang)}</b>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-red-700" style={{ width: `${(x.n / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
