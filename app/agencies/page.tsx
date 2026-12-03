"use client";
import { useEffect, useState } from "react";
import { AgencyLookup } from "@/components/agency-lookup";
import { digits } from "@/lib/format";
import { useLang } from "@/components/lang";

type Stats = { total: number; counts: Record<string, number>; snapshot: string | null };

export default function Agencies() {
  const { lang } = useLang();
  const en = lang === "en";
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => {
    fetch("/api/agency?stats=1").then((r) => (r.ok ? r.json() : null)).then(setS).catch(() => {});
  }, []);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{en ? "Check a recruitment agency" : "भर्ना एजेन्सी जाँच्नुहोस्"}</h1>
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
      <AgencyLookup />
    </div>
  );
}
