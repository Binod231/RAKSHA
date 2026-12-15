"use client";
import { PlaneLoader } from "./plane-loader";
import { useState, type FormEvent } from "react";
import { useLang } from "./lang";
import { SearchIcon } from "./icons";

type Row = { name: string; ref: string; status: string; district: string; address: string; detail: string; snapshot_date: string };
type Kind = "medical" | "orientation" | "insurance";

const TEXT = {
  medical: { en: "Medical centre name", ne: "स्वास्थ्य परीक्षण केन्द्रको नाम" },
  orientation: { en: "Orientation training centre name", ne: "अभिमुखीकरण तालिम केन्द्रको नाम" },
  insurance: { en: "Insurance company name", ne: "बीमा कम्पनीको नाम" },
};

/** Live search of DoFE's public lists of approved medical centres, orientation centres and insurers. */
export function ProviderLookup({ kind }: { kind: Kind }) {
  const { lang } = useLang();
  const en = lang === "en";
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);

  async function search(e: FormEvent) {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/provider?kind=${kind}&q=${encodeURIComponent(q.trim())}`);
      setRows(r.ok ? (await r.json()).results : []);
    } catch {
      setRows([]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3.5" data-testid={`provider-${kind}`}>
      <form onSubmit={search} className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={60}
            placeholder={TEXT[kind][lang]}
            aria-label={TEXT[kind][lang]}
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
            ? "Not found in DoFE's list. Do not pay or take the test there until DoFE confirms it is approved."
            : "विभागको सूचीमा भेटिएन। विभागले स्वीकृत भएको पुष्टि नगरेसम्म त्यहाँ पैसा नतिर्नुहोस् वा परीक्षण नगराउनुहोस्।"}
        </p>
      )}
      {rows && rows.length > 0 && (
        <ul className="space-y-2.5">
          {rows.map((r) => (
            <li key={r.ref} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <b className="text-slate-950">{r.name}</b>
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-bold text-white ${
                    r.status === "active" ? "bg-emerald-600" : r.status === "inactive" ? "bg-amber-600" : "bg-red-700"
                  }`}
                >
                  {r.status.toUpperCase()}
                </span>
              </div>
              {(r.district || r.address) && (
                <p className="mt-1 text-sm text-slate-600">{[r.district, r.address].filter(Boolean).join(" · ")}</p>
              )}
              {r.detail && <p className="text-sm text-slate-600">{r.detail}</p>}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-slate-500">
        {en ? `Source: DoFE public lists (copy of ${rows?.[0]?.snapshot_date ?? "3 Dec 2026"}). Confirm on ` : "स्रोत: विभागको सार्वजनिक सूची। यकिन गर्नुहोस् "}
        <a className="font-medium text-blue-800 underline" href="https://foreignjob.dofe.gov.np" target="_blank" rel="noreferrer">
          foreignjob.dofe.gov.np
        </a>
      </p>
    </div>
  );
}
