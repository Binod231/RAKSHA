"use client";
import { PlaneLoader } from "@/components/plane-loader";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { backend } from "@/lib/backend";
import { pdfToImages } from "@/lib/pdfpages";
import { checkPhoto, PHOTO_ADVICE, type PhotoIssue } from "@/lib/imagecheck";
import { DisplayBar } from "@/components/display";
import type { AnalysisResult } from "@/lib/types";
import { ResultView } from "@/components/result-view";
import { UI, useLang, useT } from "@/components/lang";
import { CameraIcon, InfoIcon, LockIcon, ShieldAlertIcon } from "@/components/icons";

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
  GUEST_LIMIT: {
    ne: "खाता बिना दिनमा २ वटा सम्झौता जाँच्न सकिन्छ। थप जाँच्न निःशुल्क खाता खोल्नुहोस्।",
    en: "Without an account you can check 2 contracts a day. Create a free account to check more.",
  },
  GUEST_BUSY: {
    ne: "आज धेरै मानिसले सम्झौता जाँचिरहेका छन्। जारी राख्न निःशुल्क खाता खोल्नुहोस्।",
    en: "Many people are checking contracts today. Create a free account to continue.",
  },
  TOO_LARGE: { ne: "फाइल ५ MB भन्दा ठूलो छ।", en: "The file is larger than 5 MB." },
  BAD_TYPE: { ne: "PDF, PNG, JPEG वा WebP फाइल प्रयोग गर्नुहोस्।", en: "Use a PDF, PNG, JPEG or WebP file." },
  IS_PERMIT: { ne: "यो श्रम स्वीकृति वा भिसा जस्तो देखिन्छ, सम्झौता होइन। रक्षाले परमिट असली हो कि होइन भन्न सक्दैन: त्यो वैदेशिक रोजगार विभागले मात्र पुष्टि गर्न सक्छ। तल 'परमिट ठगी जाँच' प्रयोग गर्नुहोस्।", en: "This looks like a work permit or visa, not a contract. Raksha cannot tell whether a permit is genuine: only DoFE can confirm that. Use the permit check below, and upload the job contract here." },
  NOT_A_CONTRACT: {
    ne: "यो रोजगार सम्झौता जस्तो देखिएन। श्रम स्वीकृति (वर्क परमिट) हो भने तल 'परमिट ठगी जाँच' प्रयोग गर्नुहोस्।",
    en: "This does not look like a job contract. If it is a work permit, use the permit check below.",
  },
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
  const [photoIssues, setPhotoIssues] = useState<PhotoIssue[]>([]);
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

  if (auth === "checking") {
    return (
      <PlaneLoader />
    );
  }
  if (result) {
    // a guest's result is not saved, so offer an account to keep it and share it with family
    return (
      <ResultView
        data={result}
        actions={
          auth === "out" ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
              <p className="text-sm text-slate-700">
                {t({
                  ne: "यो नतिजा सुरक्षित गरिएको छैन। राख्न र परिवारसँग सेयर गर्न निःशुल्क खाता खोल्नुहोस्।",
                  en: "This result is not saved. Create a free account to keep it and share it with family.",
                })}
              </p>
              <Link href="/sign-in?next=/analyze" className="btn-primary shrink-0 text-sm">
                {t({ ne: "निःशुल्क खाता खोल्नुहोस्", en: "Create a free account" })}
              </Link>
            </div>
          ) : undefined
        }
      />
    );
  }

  const steps = [
    { ne: "कागज पढ्दै…", en: "Reading the document…" },
    { ne: "सर्तहरू नेपालीमा बुझाउँदै…", en: "Explaining the terms…" },
    { ne: "नियमसँग जाँच्दै…", en: "Checking the rules…" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">{t(UI.analyze)}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {t({
            ne: "सम्झौताको फोटो वा PDF राख्नुहोस् — रक्षाले मुख्य सर्त नेपालीमा बुझाउँछ र रातो झण्डा देखाउँछ।",
            en: "Upload photos or a PDF of your contract — Raksha translates key terms into Nepali and flags risks.",
          })}{" "}
          {t({
            ne: "कुनै पनि देशको सम्झौता जाँच्न सकिन्छ।",
            en: "A contract for any country can be checked.",
          })}
        </p>
      </div>

      <DisplayBar />

      {auth === "out" && (
        <div className="flex flex-col gap-2 rounded-xl border border-slate-300 border-l-4 border-l-blue-900 bg-white px-4 py-3 text-sm text-slate-900 sm:flex-row sm:items-center sm:justify-between" data-testid="guest-note">
          <span>
            {t({
              ne: "खाता बिना दिनमा २ वटा सम्झौता जाँच्न सकिन्छ। नतिजा सुरक्षित गरिँदैन।",
              en: "No account needed: you can check 2 contracts a day. The result is not saved.",
            })}
          </span>
          <Link href="/sign-in?next=/analyze" className="shrink-0 font-bold text-blue-900 underline underline-offset-2">
            {t({ ne: "साइन इन गरेर १० वटासम्म", en: "Sign in for up to 10" })}
          </Link>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-start gap-2.5 rounded-xl border border-slate-300 border-l-4 border-l-blue-900 bg-white px-3.5 py-3 text-sm text-slate-900">
          <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-blue-800" />
          <span>
            {t(UI.privacy)}{" "}
            <Link href="/privacy" className="font-semibold underline">
              {t({ ne: "थप जान्नुहोस्", en: "Learn more" })}
            </Link>
          </span>
        </div>
        <div className="flex items-start gap-2.5 rounded-xl border border-slate-300 border-l-4 border-l-accent bg-white px-3.5 py-3 text-sm text-slate-900">
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>
            {t({
              ne: "आफ्नै वास्तविक सम्झौता राख्न सकिन्छ। अरूको व्यक्तिगत कागजात नराख्नुहोस्।",
              en: "You may upload your own real contract. Do not upload other people's personal documents.",
            })}
          </span>
        </div>
      </div>

      <label
        className={`group flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
          fileName
            ? "border-blue-700 bg-blue-50/50"
            : "border-slate-300 bg-white hover:border-blue-800 hover:bg-blue-50/30"
        }`}
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-900 transition-transform group-hover:scale-105">
          <CameraIcon className="h-7 w-7" />
        </span>
        <div>
          <span className="block text-lg font-bold text-slate-900" aria-live="polite">
            {fileName ?? t({ ne: "फोटो खिच्नुहोस् वा फाइल छान्नुहोस्", en: "Take a photo or choose a file" })}
          </span>
          <span className="mt-1 block text-sm text-slate-500">
            {t({ ne: "PDF वा फोटो (बढीमा ४ पेज) · जम्मा ५ MB सम्म", en: "PDF or photos (up to 4 pages) · 5 MB in total" })}
          </span>
        </div>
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
            setPhotoIssues([]);
            // Warn about a dark or blurry photo now, while it is easy to take it again.
            Promise.all(f.slice(0, 4).map(checkPhoto)).then((all) => setPhotoIssues([...new Set(all.flat())]));
          }}
        />
      </label>

      <div role="status" aria-live="polite">
        {photoIssues.length > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950" data-testid="photo-issues">
            <p className="font-bold">{t({ ne: "फोटो फेरि खिच्नु राम्रो हुन सक्छ:", en: "It may be better to take the photo again:" })}</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {photoIssues.map((i) => (
                <li key={i}>{t(PHOTO_ADVICE[i])}</li>
              ))}
            </ul>
            <p className="mt-1 text-sm">{t({ ne: "चाहेमा यही फोटो पनि पठाउन सकिन्छ।", en: "You can still send this photo if you want." })}</p>
          </div>
        )}
      </div>

      <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs" data-testid="promise-form">
        <summary className="cursor-pointer text-base font-bold text-slate-900 sm:text-lg">
          {t({ ne: "एजेन्टले के भनेको थियो? (ऐच्छिक)", en: "What did the agent tell you? (optional)" })}
        </summary>
        <p className="mt-1.5 text-sm text-slate-600">
          {t({
            ne: "जे भनिएको थियो लेख्नुहोस्। हामी सम्झौतासँग दाँजेर फरक देखाउँछौं।",
            en: "Type what you were promised. We compare it with the contract and show any difference.",
          })}
        </p>
        <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
          {([
            ["job", { ne: "काम", en: "Job" }, "text"],
            ["fee", { ne: "तिर्नुपर्ने शुल्क (रु)", en: "Fee you were told (NPR, 0 if free)" }, "number"],
            ["wage", { ne: "मासिक तलब", en: "Monthly wage" }, "number"],
            ["currency", { ne: "मुद्रा (जस्तै MYR, QAR)", en: "Currency (e.g. MYR, QAR)" }, "text"],
            ["hours", { ne: "दैनिक घण्टा", en: "Hours per day" }, "number"],
            ["months", { ne: "सम्झौताको महिना", en: "Contract months" }, "number"],
          ] as const).map(([k, label, type]) => (
            <label key={k} className="block text-sm">
              <span className="font-semibold text-slate-700">{t(label)}</span>
              <input
                type={type}
                min={type === "number" ? 0 : undefined}
                maxLength={type === "text" ? 40 : undefined}
                value={told[k]}
                onChange={(e) => setTold({ ...told, [k]: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-base text-slate-900 focus:border-blue-800 focus:bg-white"
              />
            </label>
          ))}
        </div>
      </details>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          <ShieldAlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
          <div>
            <span>{error}</span>{" "}
            {(errorCode === "GUEST_LIMIT" || errorCode === "GUEST_BUSY" || errorCode === "SIGN_IN_REQUIRED") && (
              <Link href="/sign-in?next=/analyze" className="font-bold underline">
                {t({ ne: "निःशुल्क खाता खोल्नुहोस्", en: "Create a free account" })}
              </Link>
            )}{" "}
            {(errorCode === "NOT_A_CONTRACT" || errorCode === "IS_PERMIT") && (
              <Link href="/verify" className="font-bold underline">
                {t({ ne: "परमिट ठगी जाँच", en: "Is my permit a scam?" })}
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <button
          onClick={run}
          aria-busy={busy}
          disabled={busy || !fileName}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-900 px-5 py-4 text-lg font-bold text-white shadow-sm transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy && (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />
          )}
          <span>{busy ? steps[step][lang] : t(UI.analyze)}</span>
        </button>
        {/* Read out by screen readers: the button label above changes silently. */}
        <p role="status" aria-live="polite" className="sr-only">
          {busy ? `${steps[step][lang]} ${lang === "ne" ? "यसले करिब ३० सेकेन्ड लाग्न सक्छ।" : "This can take about 30 seconds."}` : ""}
        </p>
        {busy && <PlaneLoader compact label={`${steps[step][lang]} ${t({ ne: "यसले करिब ३० सेकेन्ड लाग्न सक्छ।", en: "This can take about 30 seconds." })}`} />}
      </div>
    </div>
  );
}
