"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { backend, hasBackendConfiguration } from "@/lib/backend";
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
  const backendReady = hasBackendConfiguration();
  const [row, setRow] = useState<AnalysisRow | null | undefined>(backendReady ? undefined : null);
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);

  useEffect(() => {
    if (!backendReady) return;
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
  }, [backendReady, id]);

  async function setShare(on: boolean) {
    const value = on ? newToken() : null;
    const { error } = await backend().from("analyses").update({ share_token: value }).eq("id", id);
    if (!error) setToken(value);
  }

  async function remove() {
    setDeleting(true);
    setDeleteError(false);
    // Row level security lets a signed-in user delete only their own rows. select() returns what was deleted.
    const { data, error } = await backend().from("analyses").delete().eq("id", id).select("id");
    if (error || !data?.length) {
      setDeleting(false);
      setDeleteError(true);
      return;
    }
    router.push("/history");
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
      <section className="rounded-2xl border border-slate-200 bg-white p-4 print:hidden" data-testid="delete-section">
        <h2 className="text-sm font-bold text-slate-900">{t({ ne: "यो नतिजा मेटाउनुहोस्", en: "Delete this result" })}</h2>
        <p className="mt-1 text-xs text-slate-500">
          {t({
            ne: "मेटाएपछि यो नतिजा र यसको सेयर लिङ्क सधैँका लागि हट्छ। फाइल पहिल्यै सुरक्षित गरिएको थिएन।",
            en: "Deleting removes this result and its share link for good. Your file was never stored.",
          })}
        </p>
        {!confirmDelete ? (
          <button
            className="mt-3 rounded-xl border border-red-300 bg-white px-3.5 py-2 text-sm font-semibold text-red-800 hover:bg-red-50"
            onClick={() => setConfirmDelete(true)}
          >
            {t({ ne: "मेटाउनुहोस्...", en: "Delete..." })}
          </button>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2" role="alertdialog" aria-label={t({ ne: "मेटाउने पुष्टि", en: "Confirm delete" })}>
            <span className="text-sm font-semibold text-slate-900">{t({ ne: "साँच्चै मेटाउने?", en: "Delete for good?" })}</span>
            <button
              disabled={deleting}
              className="rounded-xl bg-red-700 px-3.5 py-2 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-60"
              onClick={remove}
              data-testid="confirm-delete"
            >
              {deleting ? "..." : t({ ne: "हो, मेटाउनुहोस्", en: "Yes, delete" })}
            </button>
            <button
              disabled={deleting}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              onClick={() => setConfirmDelete(false)}
            >
              {t({ ne: "रद्द गर्नुहोस्", en: "Cancel" })}
            </button>
          </div>
        )}
        {deleteError && (
          <p role="alert" className="mt-2 text-sm font-medium text-red-800">
            {t({ ne: "मेटाउन सकिएन। फेरि प्रयास गर्नुहोस्।", en: "Could not delete. Please try again." })}
          </p>
        )}
      </section>
    </div>
  );
}
