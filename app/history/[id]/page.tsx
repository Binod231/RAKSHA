"use client";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { backend } from "@/lib/backend";
import { rowToResult, type AnalysisRow } from "@/lib/rows";
import { ResultView } from "@/components/result-view";
import { UI, useT } from "@/components/lang";
import { ArrowLeftIcon, CopyIcon, LinkIcon } from "@/components/icons";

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

  if (row === undefined) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
        {t({ ne: "लोड हुँदैछ...", en: "Loading..." })}
      </div>
    );
  }
  if (row === null) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <p className="text-slate-700">
          {t({ ne: "नतिजा भेटिएन।", en: "Result not found." })}{" "}
          <Link className="font-semibold text-blue-800 underline" href="/history">
            {t(UI.history)}
          </Link>
        </p>
      </div>
    );
  }

  const link = token ? `${window.location.origin}/s/${token}` : null;
  return (
    <div className="space-y-5">
      <Link
        href="/history"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950 print:hidden"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        <span>{t(UI.history)}</span>
      </Link>
      <ResultView
        data={rowToResult(row)}
        title={row.title}
        actions={
          <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs print:hidden">
            {link ? (
              <>
                <p className="break-all rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700" data-testid="share-link">
                  {link}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-slate-800"
                    onClick={() => {
                      navigator.clipboard?.writeText(link);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                  >
                    <CopyIcon className="h-4 w-4" />
                    <span>{copied ? t(UI.copied) : t(UI.copy)}</span>
                  </button>
                  <button
                    className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    onClick={() => setShare(false)}
                  >
                    {t(UI.stopShare)}
                  </button>
                </div>
                <p className="text-xs text-slate-500">
                  {t({
                    ne: "लिङ्क पाउने जो कोहीले यो नतिजा हेर्न सक्छ (सम्पादन गर्न सक्दैन)।",
                    en: "Anyone with this link can view this result (read-only).",
                  })}
                </p>
              </>
            ) : (
              <button
                className="inline-flex items-center gap-2 rounded-xl bg-blue-900 px-4 py-2.5 text-sm font-bold text-white shadow-2xs hover:bg-blue-800"
                onClick={() => setShare(true)}
              >
                <LinkIcon className="h-4 w-4" />
                <span>{t(UI.share)}</span>
              </button>
            )}
          </div>
        }
      />
    </div>
  );
}
