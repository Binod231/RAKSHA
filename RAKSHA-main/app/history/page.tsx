"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { backend, hasBackendConfiguration } from "@/lib/backend";
import { UI, useLang, useT } from "@/components/lang";
import { digits } from "@/lib/format";
import { ArrowRightIcon, FileTextIcon } from "@/components/icons";

type Item = { id: string; title: string; verdict: "safe" | "risky" | "do_not_sign"; flag_count: number; created_at: string };
const BADGE = {
  safe: "bg-emerald-600 text-white",
  risky: "bg-amber-500 text-slate-950",
  do_not_sign: "bg-red-700 text-white",
} as const;
const LABEL = { safe: UI.verdictSafe, risky: { ne: "जोखिमपूर्ण", en: "Risky" }, do_not_sign: UI.verdictNo };

export default function History() {
  const t = useT();
  const { lang } = useLang();
  const backendReady = hasBackendConfiguration();
  const [items, setItems] = useState<Item[] | null>(null);
  const [signedIn, setSignedIn] = useState(backendReady);

  useEffect(() => {
    if (!backendReady) return;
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
  }, [backendReady]);

  if (!signedIn) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <p className="text-slate-700">
          {t({ ne: "इतिहास हेर्न साइन इन गर्नुहोस्।", en: "Sign in to view your saved contract checks." })}
        </p>
        <Link
          className="glass-button mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
          href="/sign-in?next=/history"
        >
          <span>{t(UI.signIn)}</span>
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
    );
  }
  if (!items) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
        {lang === "ne" ? "लोड हुँदैछ..." : "Loading..."}
      </div>
    );
  }

  const flags = items.reduce((s, i) => s + i.flag_count, 0);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">{t(UI.history)}</h1>
        <Link
          href="/analyze"
          className="glass-button inline-flex items-center gap-1.5 rounded-xl bg-blue-900 px-4 py-2 text-sm font-bold text-white shadow-2xs hover:bg-blue-800"
        >
          <span>{t(UI.analyze)}</span>
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>

      {items.length > 0 && (
        <p
          className="rounded-xl border border-blue-100 bg-blue-50/80 px-4 py-3 text-sm font-semibold text-blue-950 sm:text-base"
          data-testid="history-impact"
        >
          {lang === "ne"
            ? `तपाईंले ${digits(items.length, lang)} सम्झौता जाँच्नुभयो र ${digits(flags, lang)} रातो झण्डा भेटियो।`
            : `You checked ${items.length} contract${items.length === 1 ? "" : "s"} and found ${flags} red flag${flags === 1 ? "" : "s"}.`}
        </p>
      )}

      {items.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xs">
          <FileTextIcon className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-3 text-slate-600">{t({ ne: "अहिलेसम्म कुनै नतिजा छैन।", en: "No results yet." })}</p>
          <Link
            className="glass-button mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
            href="/analyze"
          >
            <span>{t(UI.analyze)}</span>
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      )}

      <ul className="space-y-2.5">
        {items.map((i) => (
          <li key={i.id}>
            <Link
              href={`/history/${i.id}`}
              className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:border-blue-800 hover:shadow-sm"
            >
              <span className="min-w-0">
                <b className="block truncate text-base text-slate-950 group-hover:text-blue-900">{i.title}</b>
                <span className="mt-0.5 block text-sm text-slate-500">
                  {new Date(i.created_at).toLocaleDateString(lang === "ne" ? "ne-NP" : "en-GB")}
                </span>
              </span>
              <span className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${BADGE[i.verdict]}`}>
                {t(LABEL[i.verdict])}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
