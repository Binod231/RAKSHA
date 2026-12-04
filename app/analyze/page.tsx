"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { backend } from "@/lib/backend";
import { pdfToImages } from "@/lib/pdfpages";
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
  NOT_A_CONTRACT: { ne: "यो रोजगार सम्झौता जस्तो देखिएन। श्रम स्वीकृति (वर्क परमिट) हो भने तल 'परमिट ठगी जाँच' प्रयोग गर्नुहोस्।", en: "This does not look like a job contract. If it is a work permit, use the permit check below." },
  AI_FAILED: { ne: "कागज पढ्न सकिएन। स्पष्ट फोटो खिचेर फेरि प्रयास गर्नुहोस्।", en: "We could not read this document. Try a clearer photo." },
  NO_FILE: { ne: "फोटो वा PDF छान्नुहोस्।", en: "Choose a photo or PDF." },
  NEEDS_IMAGES: { ne: "यो कागज पढ्न पेजको फोटो पठाउनुहोस्।", en: "Please send photos of the pages." },
  TOO_MANY: { ne: "बढीमा ४ पेज पठाउन सकिन्छ।", en: "You can send at most 4 pages." },
};

export default function Analyze() {
  const t = useT();
  const { lang } = useLang();
  const router = useRouter();
  const [auth, setAuth] = useState<"checking" | "out" | "in">("checking");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [told, setTold] = useState({ job: "", wage: "", currency: "", hours: "", months: "", fee: "" });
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
    const picked = Array.from(input.current?.files ?? []).slice(0, 4);
    const raw = picked[0];
    if (!raw) return setError(t(ERRORS.NO_FILE));
    setError(null);
    setErrorCode(null);
    setBusy(true);
    setStep(0);
    try {
      const parts = await Promise.all(picked.map(prepare));
      const file = parts[0];
      if (parts.reduce((n, f) => n + f.size, 0) > MAX) throw { code: "TOO_LARGE" };
      const promise = {
        job: told.job || undefined,
        wage: told.wage && told.currency ? { amount: told.wage, currency: told.currency } : undefined,
        hours_per_day: told.hours || undefined,
        contract_months: told.months || undefined,
        fee_npr: told.fee === "" ? undefined : told.fee,
      };
      const send = async (parts: File[]) => {
        const body = new FormData();
        for (const p of parts) body.append("file", p);
        if (Object.values(promise).some((v) => v !== undefined)) body.set("promise", JSON.stringify(promise));
        const res = await fetch("/api/analyze", { method: "POST", body });
        return { res, json: await res.json().catch(() => ({})) };
      };
      let { res, json } = await send(parts);
      // A PDF that is not in English or Malay: render its pages to images here and send those instead.
      if ((!res.ok || json?.error) && json?.error?.code === "NEEDS_IMAGES" && parts.length === 1 && file.type === "application/pdf") {
        setStep(1);
        ({ res, json } = await send(await pdfToImages(file)));
      }
      if (!res.ok || json?.error) throw { code: json?.error?.code ?? "AI_FAILED" };
      if (input.current) input.current.value = "";
      setFileName(null);
      if (json.id) router.push(`/history/${json.id}`);
      else setResult(json.result);
    } catch (e) {
      const code = (e as { code?: string })?.code ?? "AI_FAILED";
      setErrorCode(code);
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
        <span className="text-sm text-slate-600">{t({ ne: "PDF वा फोटो (बढीमा ४ पेज) · जम्मा ५ MB सम्म", en: "PDF or photos (up to 4 pages) · 5 MB in total" })}</span>
        <input
          ref={input}
          type="file"
          accept="application/pdf,image/png,image/jpeg,image/webp"
          capture="environment"
          className="sr-only"
          multiple
          onChange={(e) => {
            const f = Array.from(e.target.files ?? []);
            setFileName(f.length > 1 ? `${f.length} pages` : (f[0]?.name ?? null));
          }}
        />
      </label>

      <details className="rounded-lg border bg-white p-4" data-testid="promise-form">
        <summary className="cursor-pointer text-lg font-bold">
          {t({ ne: "एजेन्टले के भनेको थियो? (ऐच्छिक)", en: "What did the agent tell you? (optional)" })}
        </summary>
        <p className="mt-2 text-sm text-slate-600">
          {t({ ne: "जे भनिएको थियो लेख्नुहोस्। हामी सम्झौतासँग दाँजेर फरक देखाउँछौं।", en: "Type what you were promised. We compare it with the contract and show any difference." })}
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {([
            ["job", { ne: "काम", en: "Job" }, "text"],
            ["fee", { ne: "तिर्नुपर्ने शुल्क (रु)", en: "Fee you were told (NPR, 0 if free)" }, "number"],
            ["wage", { ne: "मासिक तलब", en: "Monthly wage" }, "number"],
            ["currency", { ne: "मुद्रा (जस्तै MYR, QAR)", en: "Currency (e.g. MYR, QAR)" }, "text"],
            ["hours", { ne: "दैनिक घण्टा", en: "Hours per day" }, "number"],
            ["months", { ne: "सम्झौताको महिना", en: "Contract months" }, "number"],
          ] as const).map(([k, label, type]) => (
            <label key={k} className="block text-sm">
              <span className="font-medium">{t(label)}</span>
              <input
                type={type}
                min={type === "number" ? 0 : undefined}
                maxLength={type === "text" ? 40 : undefined}
                value={told[k]}
                onChange={(e) => setTold({ ...told, [k]: e.target.value })}
                className="mt-1 w-full rounded border border-slate-400 px-2 py-1 text-base"
              />
            </label>
          ))}
        </div>
      </details>

      {error && (
        <p role="alert" className="rounded bg-red-50 px-3 py-2 text-red-800">
          {error}{" "}
          {errorCode === "NOT_A_CONTRACT" && (
            <Link href="/verify" className="font-bold underline">{t({ ne: "परमिट ठगी जाँच", en: "Is my permit a scam?" })}</Link>
          )}
        </p>
      )}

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
