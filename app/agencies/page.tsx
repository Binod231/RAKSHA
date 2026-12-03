"use client";
import { useEffect, useState } from "react";
import { AgencyLookup } from "@/components/agency-lookup";
import { ProviderLookup } from "@/components/provider-lookup";
import { digits } from "@/lib/format";
import { useLang } from "@/components/lang";

type Stats = { total: number; counts: Record<string, number>; lastSync: string | null };
type Change = { kind: string; name: string; old_status: string | null; new_status: string; changed_at: string };

export default function Agencies() {
  const { lang } = useLang();
  const en = lang === "en";
  const [s, setS] = useState<Stats | null>(null);
  const [changes, setChanges] = useState<Change[]>([]);
  const [tab, setTab] = useState<"agency" | "medical" | "orientation" | "insurance">("agency");
  useEffect(() => {
    fetch("/api/agency?stats=1").then((r) => (r.ok ? r.json() : null)).then(setS).catch(() => {});
    fetch("/api/agency?changes=1").then((r) => (r.ok ? r.json() : null)).then((j) => setChanges(j?.changes ?? [])).catch(() => {});
  }, []);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{en ? "Check an agency, medical centre or training centre" : "एजेन्सी, स्वास्थ्य केन्द्र र तालिम केन्द्र जाँच्नुहोस्"}</h1>
      <p>
        {en
          ? "Search the Department of Foreign Employment's public register. Never pay an agency before you have checked its status."
          : "वैदेशिक रोजगार विभागको सार्वजनिक दर्ता सूचीमा खोज्नुहोस्। एजेन्सीको स्थिति जाँच नगरी कुनै पैसा नतिर्नुहोस्।"}
      </p>
      {s && s.total > 0 && (
        <p className="rounded bg-blue-50 px-3 py-2 font-semibold text-blue-950" data-testid="register-stats">
          {en
            ? `${s.total.toLocaleString("en-US")} agencies in the register: ${s.counts.active.toLocaleString("en-US")} active, ${s.counts.blocked.toLocaleString("en-US")} blocked, ${s.counts.expired} renewal expired, ${s.counts.inactive} inactive, ${s.counts.suspended} suspended.`
            : `दर्ता सूचीमा ${digits(s.total.toLocaleString("en-US"), lang)} एजेन्सी: ${digits(s.counts.active.toLocaleString("en-US"), lang)} सक्रिय, ${digits(s.counts.blocked.toLocaleString("en-US"), lang)} ब्लक, ${digits(s.counts.expired, lang)} नवीकरण सकिएको, ${digits(s.counts.inactive, lang)} निष्क्रिय, ${digits(s.counts.suspended, lang)} निलम्बित।`}
        </p>
      )}
      <div role="tablist" className="flex flex-wrap gap-2">
        {(
          [
            ["agency", { en: "Recruitment agency", ne: "भर्ना एजेन्सी" }],
            ["medical", { en: "Medical centre", ne: "स्वास्थ्य परीक्षण केन्द्र" }],
            ["orientation", { en: "Orientation training", ne: "अभिमुखीकरण तालिम" }],
            ["insurance", { en: "Insurance", ne: "बीमा" }],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`rounded-full border px-4 py-1 font-medium ${tab === k ? "bg-blue-900 text-white" : "bg-white"}`}
          >
            {label[lang]}
          </button>
        ))}
      </div>
      {tab === "agency" ? <AgencyLookup /> : <ProviderLookup key={tab} kind={tab} />}
      {s?.lastSync && (
        <p className="text-xs text-slate-600" data-testid="last-sync">
          {en ? "Register last refreshed from DoFE: " : "विभागबाट दर्ता सूची पछिल्लो पटक अद्यावधिक: "}
          {new Date(s.lastSync).toLocaleString(en ? "en-GB" : "ne-NP")}
          {en ? ". Every search also checks DoFE live." : "। हरेक खोजले विभागमा प्रत्यक्ष पनि जाँच्छ।"}
        </p>
      )}
      {changes.length > 0 && (
        <section data-testid="recent-changes">
          <h2 className="mb-2 text-lg font-bold">{en ? "Recent changes at DoFE" : "विभागमा हालका परिवर्तन"}</h2>
          <ul className="space-y-1 text-sm">
            {changes.map((c, i) => (
              <li key={i} className="rounded border bg-white px-3 py-1">
                <b>{c.name}</b>{" "}
                {c.old_status ? (
                  <>{c.old_status.toUpperCase()} → <b>{c.new_status.toUpperCase()}</b></>
                ) : (
                  <>{en ? "added as" : "थपियो:"} <b>{c.new_status.toUpperCase()}</b></>
                )}
                <span className="text-slate-500"> · {c.kind} · {new Date(c.changed_at).toLocaleDateString(en ? "en-GB" : "ne-NP")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="text-sm text-slate-600">
        {en
          ? "The medical test, orientation training and insurance must be done at places DoFE lists. A permit that arrives before these are done is a warning sign."
          : "स्वास्थ्य परीक्षण, अभिमुखीकरण तालिम र बीमा विभागको सूचीमा भएका ठाउँमै गर्नुपर्छ। यी पूरा हुनुअघि परमिट आयो भने त्यो शंकास्पद हो।"}
      </p>
    </div>
  );
}
