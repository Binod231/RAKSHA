"use client";
import { useState, type FormEvent } from "react";
import { useLang } from "./lang";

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
    <div className="space-y-3" data-testid={`provider-${kind}`}>
      <form onSubmit={search} className="flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          maxLength={60}
          placeholder={TEXT[kind][lang]}
          aria-label={TEXT[kind][lang]}
          className="min-w-0 flex-1 rounded-lg border border-slate-400 px-3 py-2 text-base"
        />
        <button disabled={busy} className="rounded-lg bg-blue-900 px-4 py-2 font-bold text-white disabled:opacity-60">
          {busy ? "…" : en ? "Check" : "जाँच्नुहोस्"}
        </button>
      </form>
      {rows && rows.length === 0 && (
        <p className="rounded border bg-white p-3">
          {en
            ? "Not found in DoFE's list. Do not pay or take the test there until DoFE confirms it is approved."
            : "विभागको सूचीमा भेटिएन। विभागले स्वीकृत भएको पुष्टि नगरेसम्म त्यहाँ पैसा नतिर्नुहोस् वा परीक्षण नगराउनुहोस्।"}
        </p>
      )}
      {rows && rows.length > 0 && (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.ref} className="rounded-lg border bg-white p-3">
              <p>
                <b>{r.name}</b>{" "}
                <span className={`ml-1 rounded px-2 py-0.5 text-sm font-bold text-white ${r.status === "active" ? "bg-emerald-600" : r.status === "inactive" ? "bg-amber-600" : "bg-red-700"}`}>
                  {r.status.toUpperCase()}
                </span>
              </p>
              {(r.district || r.address) && <p className="text-sm text-slate-600">{[r.district, r.address].filter(Boolean).join(" · ")}</p>}
              {r.detail && <p className="text-sm text-slate-600">{r.detail}</p>}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-slate-600">
        {en ? `Source: DoFE public lists (copy of ${rows?.[0]?.snapshot_date ?? "3 Dec 2026"}). Confirm on ` : "स्रोत: विभागको सार्वजनिक सूची। यकिन गर्नुहोस् "}
        <a className="underline" href="https://foreignjob.dofe.gov.np" target="_blank" rel="noreferrer">foreignjob.dofe.gov.np</a>
      </p>
    </div>
  );
}
