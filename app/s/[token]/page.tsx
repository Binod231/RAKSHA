"use client";
import { use, useEffect, useState } from "react";
import { rowToResult, type AnalysisRow } from "@/lib/rows";
import { ResultView } from "@/components/result-view";
import { useT } from "@/components/lang";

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

  if (row === undefined) return <p>…</p>;
  if (row === null)
    return <p>{t({ ne: "यो लिङ्क मान्य छैन वा सेयर बन्द गरिएको छ।", en: "This link is invalid or sharing was turned off." })}</p>;
  return (
    <div className="space-y-4">
      <p className="rounded bg-sky-100 px-3 py-2 text-sm text-sky-900">
        {t({ ne: "यो नतिजा परिवारको सदस्यले सेयर गरेको हो। हेर्न मात्र मिल्छ।", en: "A family member shared this result with you. It is read-only." })}
      </p>
      <ResultView data={rowToResult(row)} title={row.title} />
    </div>
  );
}
