"use client";
import { PlaneLoader } from "./plane-loader";
import { useState, type FormEvent } from "react";
import { digits } from "@/lib/format";
import { useLang } from "./lang";
import { SearchIcon } from "./icons";

type Row = { name: string; licence_no: string; status: string; district: string; address: string; snapshot_date: string };

const COLOR: Record<string, string> = {
  active: "bg-emerald-600",
  expired: "bg-amber-600",
  inactive: "bg-amber-600",
  suspended: "bg-red-700",
  blocked: "bg-red-700",
};

/** Live search of the copy of DoFE's public register of recruitment agencies. */
export function AgencyLookup() {
  const { lang } = useLang();
  const en = lang === "en";
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);

  async function search(e: FormEvent) {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/agency?q=${encodeURIComponent(q.trim())}`);
      const j = r.ok ? await r.json() : { results: [], live: false };
      setRows(j.results);
      setLive(!!j.live);
    } catch {
      setRows([]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3.5" data-testid="agency-lookup">
      <form onSubmit={search} className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={60}
            placeholder={en ? "Agency name or licence no. (e.g. 892/067/068)" : "एजेन्सीको नाम वा इजाजत नम्बर (जस्तै 892/067/068)"}
            aria-label={en ? "Agency name or licence number" : "एजेन्सीको नाम वा इजाजत नम्बर"}
            className="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2.5 pl-9 pr-3 text-base text-slate-900 focus:border-blue-800 focus:bg-white"
          />
        </div>
        <button
          disabled={busy}
          className="rounded-xl bg-blue-900 px-5 py-2.5 text-sm font-bold text-white shadow-2xs transition-colors hover:bg-blue-800 disabled:opacity-60"
        >
          {busy ? "…" : en ? "Check" : "जाँच्नुहोस्"}
        </button>
      </form>
      {busy && <PlaneLoader compact label={en ? "Searching…" : "खोज्दैछ…"} />}
      {rows && rows.length === 0 && (
        <p className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-700">
          {en
            ? "No agency found with that name or number in DoFE's register. It may be written differently, or it may not be licensed. Check on foreignjob.dofe.gov.np."
            : "यो नाम वा नम्बरको एजेन्सी विभागको दर्ता सूचीमा भेटिएन। नाम फरक लेखिएको वा इजाजत नभएको हुन सक्छ। foreignjob.dofe.gov.np मा जाँच्नुहोस्।"}
        </p>
      )}
      {rows && rows.length > 0 && (
        <ul className="space-y-2.5">
          {rows.map((r) => (
            <li key={r.licence_no} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <b className="text-slate-950">{r.name}</b>
                <span className={`rounded-md px-2 py-0.5 text-xs font-bold text-white ${COLOR[r.status] ?? "bg-slate-600"}`}>
                  {r.status.toUpperCase()}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {en ? "Licence" : "इजाजत"} {r.licence_no} · {r.district}
              </p>
              <p className="text-sm text-slate-600">{r.address}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-slate-500" data-testid="lookup-source">
        {rows && live
          ? en
            ? "Checked live on DoFE's register just now. "
            : "अहिले नै विभागको दर्ता सूचीमा प्रत्यक्ष जाँचिएको। "
          : rows
            ? en
              ? `DoFE could not be reached, so this is our last copy (${rows[0]?.snapshot_date ?? ""}). `
              : `विभाग सम्पर्कमा आएन, त्यसैले यो हाम्रो पछिल्लो प्रति हो (${digits(rows[0]?.snapshot_date ?? "", lang)})। `
            : ""}
        {en ? "Statuses change: confirm on " : "स्थिति परिवर्तन हुन्छ: यहाँ यकिन गर्नुहोस् "}
        <a
          className="font-medium text-blue-800 underline"
          href="https://foreignjob.dofe.gov.np/Home/RecruitmentAgency"
          target="_blank"
          rel="noreferrer"
        >
          foreignjob.dofe.gov.np
        </a>
      </p>
    </div>
  );
}
