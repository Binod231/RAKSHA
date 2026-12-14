"use client";
import { DOFE_HELP, MISSIONS_LIST, embassyFor, telHref, type Contact } from "@/lib/embassies";
import { useLang } from "./lang";

function ContactLine({ c, ne }: { c: Contact; ne: boolean }) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
      <span className="text-slate-600">{ne ? c.label.ne : c.label.en}</span>
      <a href={c.kind === "tel" ? telHref(c.value) : `mailto:${c.value}`} className="break-all font-semibold text-blue-900 underline underline-offset-2">
        {c.value}
      </a>
    </li>
  );
}

/**
 * "If you need help in <country>": Nepal's embassy there, copied from its own contact page, plus DoFE's helplines.
 * For a country that is not listed, it points to the Ministry of Foreign Affairs' list of missions, and never guesses.
 */
export function EmbassyHelp({ country, countryName }: { country: string; countryName: string }) {
  const { lang } = useLang();
  const ne = lang === "ne";
  const e = embassyFor(country);
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4" data-testid="embassy-help">
      <p className="font-bold text-slate-950">{ne ? `${countryName}मा मद्दत चाहिए` : `If you need help in ${countryName}`}</p>
      {e ? (
        <>
          <p className="mt-0.5 text-sm text-slate-700">{ne ? e.name.ne : e.name.en}</p>
          <ul className="mt-2 space-y-1.5">
            {e.contacts.map((c) => (
              <ContactLine key={c.value} c={c} ne={ne} />
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-1 text-sm text-slate-700">
          {ne ? "यो देशको नेपाली नियोग परराष्ट्र मन्त्रालयको सूचीमा हेर्नुहोस्:" : "Find Nepal's embassy for this country in the Ministry of Foreign Affairs' list:"}{" "}
          <a href={MISSIONS_LIST} target="_blank" rel="noreferrer" className="font-semibold text-blue-900 underline underline-offset-2">
            mofa.gov.np
          </a>
        </p>
      )}
      <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-2">
        {DOFE_HELP.map((c) => (
          <ContactLine key={c.value} c={c} ne={ne} />
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-slate-500">
        {ne ? "नम्बर परिवर्तन हुन सक्छन्। " : "Numbers can change. "}
        {e && (
          <a href={e.source} target="_blank" rel="noreferrer" className="underline">
            {ne ? "दूतावासको सम्पर्क पृष्ठ (१४ डिसेम्बर २०२६ मा जाँचिएको)" : "Embassy contact page (checked 14 Dec 2026)"}
          </a>
        )}
      </p>
    </div>
  );
}
