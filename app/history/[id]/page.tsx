"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { backend } from "@/lib/backend";
import { rowToResult, type AnalysisRow } from "@/lib/rows";
import { ResultView } from "@/components/result-view";
import { UI, useT } from "@/components/lang";

const newToken = () => {
  const b = crypto.getRandomValues(new Uint8Array(16)); // 128 bits
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

export default function Detail({ params }: PageProps<"/history/[id]">) {
  const { id } = use(params);
  const t = useT();
  const [row, setRow] = useState<AnalysisRow | null | undefined>(undefined);
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    backend()
      .from("analyses")
      .select("id, title, verdict, extracted_terms, red_flags, questions, complaint_draft, agency_check, promise, analysis_seconds, created_at, share_token")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => {
        const r = (data as AnalysisRow | null) ?? null;
        setRow(r);
        setToken(r?.share_token ?? null);
      });
  }, [id]);

  async function setShare(on: boolean) {
    const value = on ? newToken() : null;
    const { error } = await backend().from("analyses").update({ share_token: value }).eq("id", id);
    if (!error) setToken(value);
  }

  if (row === undefined) return <p>…</p>;
  if (row === null)
    return (
      <p>
        {t({ ne: "नतिजा भेटिएन।", en: "Result not found." })} <Link className="underline" href="/history">{t(UI.history)}</Link>
      </p>
    );

  const link = token ? `${window.location.origin}/s/${token}` : null;
  return (
    <div className="space-y-4">
      <Link href="/history" className="text-sm underline print:hidden">← {t(UI.history)}</Link>
      <ResultView
        data={rowToResult(row)}
        title={row.title}
        actions={
          <div className="space-y-2 rounded-lg border bg-white p-3 print:hidden">
            {link ? (
              <>
                <p className="break-all text-sm" data-testid="share-link">{link}</p>
                <div className="flex gap-2">
                  <button
                    className="rounded bg-slate-800 px-3 py-1 text-white"
                    onClick={() => {
                      navigator.clipboard?.writeText(link);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                  >
                    {copied ? t(UI.copied) : t(UI.copy)}
                  </button>
                  <button className="rounded border px-3 py-1" onClick={() => setShare(false)}>{t(UI.stopShare)}</button>
                </div>
                <p className="text-xs text-slate-600">
                  {t({ ne: "लिङ्क पाउने जो कोहीले यो नतिजा हेर्न सक्छ (सम्पादन गर्न सक्दैन)।", en: "Anyone with this link can view this result (read-only)." })}
                </p>
              </>
            ) : (
              <button className="rounded bg-blue-900 px-4 py-2 font-bold text-white" onClick={() => setShare(true)}>
                🔗 {t(UI.share)}
              </button>
            )}
          </div>
        }
      />
    </div>
  );
}
