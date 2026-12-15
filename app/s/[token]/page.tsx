"use client";
import { use, useEffect, useState } from "react";
import { rowToResult, type AnalysisRow } from "@/lib/rows";
import { ResultView } from "@/components/result-view";
import { useT } from "@/components/lang";
import { InfoIcon } from "@/components/icons";

export default function Shared({ params }: PageProps<"/s/[token]">) {
  const { token } = use(params);
  const t = useT();
  const [row, setRow] = useState<AnalysisRow | null | undefined>(undefined);

  useEffect(() => {
    fetch(`/api/share/${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setRow)
      .catch(() => setRow(null));
  }, [token]);

  if (row === undefined) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
        {t({ ne: "लोड हुँदैछ...", en: "Loading..." })}
      </div>
    );
  }
  if (row === null) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-xs">
        {t({ ne: "यो लिङ्क मान्य छैन वा सेयर बन्द गरिएको छ।", en: "This link is invalid or sharing was turned off." })}
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2.5 rounded-xl border border-slate-300 border-l-4 border-l-blue-900 bg-white px-4 py-3 text-sm font-medium text-slate-900">
        <InfoIcon className="h-4 w-4 shrink-0 text-blue-800" />
        <span>
          {t({
            ne: "यो नतिजा परिवारको सदस्यले सेयर गरेको हो। हेर्न मात्र मिल्छ।",
            en: "A family member shared this result with you. It is read-only.",
          })}
        </span>
      </div>
      <ResultView data={rowToResult(row)} title={row.title} />
    </div>
  );
}
