"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { backend } from "@/lib/backend";
import type { AnalysisResult } from "@/lib/types";
import { ResultView } from "@/components/result-view";
import { UI, useLang, useT } from "@/components/lang";

const MAX = 5 * 1024 * 1024;

/** Shrink big phone photos in the browser so they stay under the 6 MB request limit and upload faster on slow networks. */
async function prepare(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.size < 1.5 * 1024 * 1024) return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  return blob ? new File([blob], "contract.jpg", { type: "image/jpeg" }) : file;
}

const ERRORS: Record<string, { ne: string; en: string }> = {
  SIGN_IN_REQUIRED: { ne: "कृपया साइन इन गर्नुहोस्।", en: "Please sign in." },
  RATE_LIMIT: { ne: "आजको सीमा (१० वटा) पुग्यो। भोलि फेरि प्रयास गर्नुहोस्।", en: "Daily limit (10) reached. Try again tomorrow." },
  TOO_LARGE: { ne: "फाइल ५ MB भन्दा ठूलो छ।", en: "The file is larger than 5 MB." },
  BAD_TYPE: { ne: "PDF, PNG, JPEG वा WebP फाइल प्रयोग गर्नुहोस्।", en: "Use a PDF, PNG, JPEG or WebP file." },
  NOT_A_CONTRACT: { ne: "यो रोजगार सम्झौता जस्तो देखिएन।", en: "This does not look like a job contract." },
  AI_FAILED: { ne: "कागज पढ्न सकिएन। स्पष्ट फोटो खिचेर फेरि प्रयास गर्नुहोस्।", en: "We could not read this document. Try a clearer photo." },
  NO_FILE: { ne: "फोटो वा PDF छान्नुहोस्।", en: "Choose a photo or PDF." },
};

export default function Analyze() {
  const t = useT();
  const { lang } = useLang();
  const router = useRouter();
  const [auth, setAuth] = useState<"checking" | "out" | "in">("checking");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    backend().auth.getSession().then(({ data }) => setAuth(data?.session?.user ? "in" : "out"));
  }, []);

  useEffect(() => {
    if (!busy) return;
    const id = setInterval(() => setStep((s) => Math.min(s + 1, 2)), 9000);
    return () => clearInterval(id);
  }, [busy]);

  async function run() {
    const raw = input.current?.files?.[0];
    if (!raw) return setError(t(ERRORS.NO_FILE));
    setError(null);
    setBusy(true);
    setStep(0);
    try {
      const file = await prepare(raw);
      if (file.size > MAX) throw { code: "TOO_LARGE" };
      const body = new FormData();
      body.set("file", file);
      const res = await fetch("/api/analyze", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw { code: json?.error?.code ?? "AI_FAILED" };
      if (input.current) input.current.value = "";
      setFileName(null);
      if (json.id) router.push(`/history/${json.id}`);
      else setResult(json.result);
    } catch (e) {
      const code = (e as { code?: string })?.code ?? "AI_FAILED";
      setError(t(ERRORS[code] ?? ERRORS.AI_FAILED));
    } finally {
      setBusy(false);
    }
  }

  if (auth === "checking") return <p>…</p>;
  if (auth === "out") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{t(UI.analyze)}</h1>
        <p>{t({ ne: "आफ्नो सम्झौता जाँच्न साइन इन गर्नुहोस्। साइन इन नगरी नमूना सम्झौता हेर्न सकिन्छ।", en: "Sign in to check your own contract. You can view the sample contracts without signing in." })}</p>
        <div className="flex gap-3">
          <Link href="/sign-in?next=/analyze" className="rounded-lg bg-blue-900 px-5 py-3 font-bold text-white">{t(UI.signIn)}</Link>
          <Link href="/#samples" className="rounded-lg border-2 border-blue-900 px-5 py-3 font-bold text-blue-900">{t(UI.tryDemo)}</Link>
        </div>
      </div>
    );
  }
  if (result) return <ResultView data={result} />;

  const steps = [
    { ne: "कागज पढ्दै…", en: "Reading the document…" },
    { ne: "सर्तहरू नेपालीमा बुझाउँदै…", en: "Explaining the terms…" },
    { ne: "नियमसँग जाँच्दै…", en: "Checking the rules…" },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t(UI.analyze)}</h1>
      <p className="rounded bg-emerald-50 px-3 py-2 text-emerald-900">🔒 {t(UI.privacy)}</p>
      <p className="rounded bg-amber-50 px-3 py-2 text-amber-900">
        {t({ ne: "आफ्नै वास्तविक सम्झौता राख्न सकिन्छ। अरूको व्यक्तिगत कागजात नराख्नुहोस्।", en: "You may upload your own real contract. Do not upload other people's personal documents." })}
      </p>

      <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-900 bg-white p-6 text-center">
        <span className="text-4xl" aria-hidden>📷</span>
        <span className="text-lg font-bold">{fileName ?? t({ ne: "फोटो खिच्नुहोस् वा फाइल छान्नुहोस्", en: "Take a photo or choose a file" })}</span>
        <span className="text-sm text-slate-600">PDF, PNG, JPEG, WebP · max 5 MB</span>
        <input
          ref={input}
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          capture="environment"
          className="sr-only"
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
        />
      </label>

      {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-red-800">{error}</p>}

      <button
        onClick={run}
        disabled={busy || !fileName}
        className="w-full rounded-lg bg-blue-900 px-4 py-4 text-xl font-bold text-white disabled:opacity-50"
      >
        {busy ? steps[step][lang] : t(UI.analyze)}
      </button>
      {busy && <p className="text-sm text-slate-600">{t({ ne: "यसले करिब ३० सेकेन्ड लाग्न सक्छ।", en: "This can take about 30 seconds." })}</p>}
    </div>
  );
}
