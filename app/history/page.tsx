"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { backend } from "@/lib/backend";
import { UI, useLang, useT } from "@/components/lang";
import { digits } from "@/lib/format";

type Item = { id: string; title: string; verdict: "safe" | "risky" | "do_not_sign"; flag_count: number; created_at: string };
const BADGE = { safe: "bg-emerald-600", risky: "bg-amber-500 text-black", do_not_sign: "bg-red-700" } as const;
const LABEL = { safe: UI.verdictSafe, risky: { ne: "जोखिमपूर्ण", en: "Risky" }, do_not_sign: UI.verdictNo };

export default function History() {
  const t = useT();
  const { lang } = useLang();
  const [items, setItems] = useState<Item[] | null>(null);
  const [signedIn, setSignedIn] = useState(true);

  useEffect(() => {
    (async () => {
      const b = backend();
      const { data: s } = await b.auth.getSession();
      if (!s?.session?.user) return setSignedIn(false);
      const { data } = await b
        .from("analyses")
        .select("id, title, verdict, flag_count, created_at")
        .order("created_at", { ascending: false });
      setItems((data as Item[] | null) ?? []);
    })();
  }, []);

  if (!signedIn)
    return (
      <p>
        <Link className="underline" href="/sign-in?next=/history">{t(UI.signIn)}</Link>
      </p>
    );
  if (!items) return <p>…</p>;

  const flags = items.reduce((s, i) => s + i.flag_count, 0);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t(UI.history)}</h1>
      {items.length > 0 && (
        <p className="rounded bg-blue-50 px-3 py-2 font-semibold text-blue-950" data-testid="history-impact">
          {lang === "ne"
            ? `तपाईंले ${digits(items.length, lang)} सम्झौता जाँच्नुभयो र ${digits(flags, lang)} रातो झण्डा भेटियो।`
            : `You checked ${items.length} contract${items.length === 1 ? "" : "s"} and found ${flags} red flag${flags === 1 ? "" : "s"}.`}
        </p>
      )}
      {items.length === 0 && (
        <p>
          {t({ ne: "अहिलेसम्म कुनै नतिजा छैन।", en: "No results yet." })}{" "}
          <Link className="underline" href="/analyze">{t(UI.analyze)}</Link>
        </p>
      )}
      <ul className="space-y-2">
        {items.map((i) => (
          <li key={i.id}>
            <Link href={`/history/${i.id}`} className="flex items-center justify-between gap-3 rounded-lg border bg-white p-3 hover:border-blue-900">
              <span>
                <b>{i.title}</b>
                <span className="block text-sm text-slate-600">{new Date(i.created_at).toLocaleDateString(lang === "ne" ? "ne-NP" : "en-GB")}</span>
              </span>
              <span className={`rounded px-2 py-1 text-sm font-bold text-white ${BADGE[i.verdict]}`}>{t(LABEL[i.verdict])}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
