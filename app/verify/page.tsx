"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SCAM_QUESTIONS, scamResult, type ScamAnswers } from "@/lib/scam";
import { SOURCES } from "@/lib/sources";
import { useLang, useT } from "@/components/lang";
import { ListenButton } from "@/components/listen-button";
import { DisplayBar } from "@/components/display";
import { AlertTriangleIcon, InfoIcon, ShieldAlertIcon, XCircleIcon } from "@/components/icons";

export default function Verify() {
  const t = useT();
  const { lang } = useLang();
  const en = lang === "en";
  const [a, setA] = useState<ScamAnswers>({});
  const [done, setDone] = useState(false);
  const r = scamResult(a);
  const ready = r.unanswered === 0;
  const resultHead = useRef<HTMLParagraphElement>(null);
  // Move a screen reader to the result when it appears.
  useEffect(() => {
    if (done) resultHead.current?.focus();
  }, [done]);
  const headline =
    r.level === "stop"
      ? en ? "Stop. Do not pay or travel yet." : "रोकिनुहोस्। अहिले पैसा नतिर्नुहोस्, यात्रा नगर्नुहोस्।"
      : r.level === "check"
        ? en ? "Be careful. Confirm with DoFE first." : "सावधान। पहिले विभागसँग यकिन गर्नुहोस्।"
        : en ? "No warning signs in your answers." : "तपाईंका उत्तरमा चेतावनीका संकेत भेटिएन।";
  const spoken = [headline, ...r.hits.map((h) => t(h.title)), ...r.unsure.map((q) => t(q.title))].join(en ? ". " : "। ");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
          {en ? "Is my permit or job offer a scam?" : "मेरो परमिट वा जागिरको प्रस्ताव ठगी हो?"}
        </h1>
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-slate-300 border-l-4 border-l-accent bg-white px-4 py-3 text-sm text-slate-900">
          <InfoIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            {en
              ? "Raksha cannot tell you that a permit is genuine. Only DoFE can. This check finds warning signs from the law and from DoFE's own rules, and tells you how to confirm with DoFE."
              : "परमिट असली हो भनेर रक्षाले भन्न सक्दैन: त्यो विभागले मात्र पुष्टि गर्न सक्छ। यो जाँचले कानून र विभागका नियमका आधारमा चेतावनीका संकेत देखाउँछ र विभागमा कसरी पुष्टि गर्ने भन्ने बताउँछ।"}
          </p>
        </div>
      </div>

      <DisplayBar />

      <ol className="space-y-3.5">
        {SCAM_QUESTIONS.map((q, i) => (
          <li key={q.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5">
            <p className="text-lg font-semibold leading-snug text-slate-900">
              {i + 1}. {t(q.q)}
            </p>
            <div className="mt-2 print:hidden">
              <ListenButton id={`q-${q.id}`} text={t(q.q)} quiet={i > 0} />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2.5" role="group" aria-label={t(q.q)}>
              {(["yes", "no", "unsure"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={a[q.id] === v}
                  onClick={() => {
                    setA({ ...a, [q.id]: v });
                    setDone(false);
                  }}
                  className={`min-h-14 rounded-xl border px-2 text-base font-bold transition-colors sm:text-lg ${
                    a[q.id] === v
                      ? "border-blue-900 bg-blue-900 text-white shadow-2xs"
                      : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  {v === "yes" ? (en ? "Yes" : "हो") : v === "no" ? (en ? "No" : "होइन") : en ? "Not sure" : "थाहा छैन"}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>

      <button
        disabled={!ready}
        onClick={() => setDone(true)}
        className="w-full rounded-xl bg-blue-900 px-5 py-3.5 text-lg font-bold text-white shadow-sm transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {ready
          ? en
            ? "See result"
            : "नतिजा हेर्नुहोस्"
          : en
            ? `Answer all questions (${r.unanswered} left)`
            : `सबै प्रश्नको उत्तर दिनुहोस् (${r.unanswered} बाँकी)`}
      </button>

      {done && (
        <section className="space-y-5" data-testid="scam-result">
          <div
            className={`flex items-start gap-3.5 rounded-2xl p-5 shadow-sm ${
              r.level === "stop"
                ? "bg-red-800 text-white"
                : r.level === "check"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-800 text-white"
            }`}
          >
            <span className="mt-0.5 shrink-0">
              {r.level === "stop" ? (
                <XCircleIcon className="h-7 w-7" />
              ) : r.level === "check" ? (
                <AlertTriangleIcon className="h-7 w-7" />
              ) : (
                <ShieldAlertIcon className="h-7 w-7" />
              )}
            </span>
            <div>
              <p ref={resultHead} tabIndex={-1} className="text-xl font-extrabold outline-offset-4 sm:text-2xl">
                {headline}
              </p>
              {r.level === "none" && (
                <p className="mt-1.5 text-sm opacity-90">
                  {en
                    ? "This does not prove the permit is genuine. Confirm it with DoFE using the steps below."
                    : "यसले परमिट असली भएको प्रमाणित गर्दैन। तलका उपायले विभागमा यकिन गर्नुहोस्।"}
                </p>
              )}
            </div>
          </div>

          <div className="print:hidden">
            <ListenButton id="verify-result" text={spoken} size="lg" />
          </div>

          {r.unsure.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4" data-testid="scam-unsure">
              <p className="font-bold text-slate-950">
                {en ? "You were not sure about these. Find out before you pay:" : "यी कुरामा तपाईं निश्चित हुनुहुन्न। पैसा तिर्नुअघि पत्ता लगाउनुहोस्:"}
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-800">
                {r.unsure.map((q) => (
                  <li key={q.id}>{t(q.q)}</li>
                ))}
              </ul>
            </div>
          )}

          {r.hits.length > 0 && (
            <ul className="space-y-3">
              {r.hits.map((h) => (
                <li
                  key={h.id}
                  className={`rounded-xl border border-l-4 p-4 ${
                    h.severity === "high"
                      ? "border-red-200 border-l-red-600 bg-red-50/70"
                      : "border-amber-200 border-l-amber-500 bg-amber-50/70"
                  }`}
                >
                  <p className="text-lg font-bold text-slate-950">{t(h.title)}</p>
                  <p className="mt-1 text-slate-800">{t(h.why)}</p>
                  <p className="mt-2 text-xs font-medium text-slate-600">
                    {t({ ne: "स्रोत", en: "Source" })}:{" "}
                    <a className="text-blue-800 underline" href={h.source.url} target="_blank" rel="noreferrer">
                      {h.source.label}
                    </a>
                  </p>
                </li>
              ))}
            </ul>
          )}

          <div className="rounded-2xl border-2 border-slate-800 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-xl font-extrabold text-slate-950">
              {en ? "How to confirm with DoFE" : "विभागमा कसरी यकिन गर्ने"}
            </h2>
            <ol className="list-decimal space-y-2.5 pl-6 text-slate-800">
              <li>
                {en ? (
                  <>
                    Call DoFE: toll free <b>1140</b> or 01-4792671 (contact page); its FERMS page also lists hotline <b>1141</b> and call centre{" "}
                    <b>16600150005</b>. Numbers can change, so confirm on dofe.gov.np.
                  </>
                ) : (
                  <>
                    विभागमा फोन गर्नुहोस्: टोल फ्री <b>1140</b> वा 01-4792671 (सम्पर्क पृष्ठ); FERMS पृष्ठमा हटलाइन <b>1141</b> र कल सेन्टर{" "}
                    <b>16600150005</b> पनि छ। नम्बर परिवर्तन हुन सक्छ: dofe.gov.np मा यकिन गर्नुहोस्।
                  </>
                )}
              </li>
              <li>
                {en ? (
                  <>
                    Log in to your own account at{" "}
                    <a className="font-medium text-blue-800 underline" href={SOURCES.dofeFeims.url} target="_blank" rel="noreferrer">
                      feims.dofe.gov.np
                    </a>{" "}
                    with your passport number and check your record yourself. Never give your password or OTP to anyone.
                  </>
                ) : (
                  <>
                    आफ्नै पासपोर्ट नम्बरले{" "}
                    <a className="font-medium text-blue-800 underline" href={SOURCES.dofeFeims.url} target="_blank" rel="noreferrer">
                      feims.dofe.gov.np
                    </a>{" "}
                    मा लगइन गरी आफ्नो विवरण आफैं हेर्नुहोस्। पासवर्ड वा OTP कसैलाई नदिनुहोस्।
                  </>
                )}
              </li>
              <li>
                {en ? (
                  <>
                    Check the agency, medical centre and training centre on the{" "}
                    <Link className="font-medium text-blue-800 underline" href="/agencies">
                      agency search
                    </Link>
                    .
                  </>
                ) : (
                  <>
                    <Link className="font-medium text-blue-800 underline" href="/agencies">
                      एजेन्सी खोज
                    </Link>
                    मा एजेन्सी, स्वास्थ्य केन्द्र र तालिम केन्द्र जाँच्नुहोस्।
                  </>
                )}
              </li>
              <li>
                {en ? (
                  <>
                    Keep every receipt and bank voucher. If you have been cheated, file a complaint at{" "}
                    <a className="font-medium text-blue-800 underline" href={SOURCES.dofeComplaints.url} target="_blank" rel="noreferrer">
                      ujuri.dofe.gov.np
                    </a>{" "}
                    or at the Department in Tahachal, Kathmandu. The usual limit is one year (section 60).
                  </>
                ) : (
                  <>
                    हरेक रसिद र बैंक भौचर राख्नुहोस्। ठगिएको भए{" "}
                    <a className="font-medium text-blue-800 underline" href={SOURCES.dofeComplaints.url} target="_blank" rel="noreferrer">
                      ujuri.dofe.gov.np
                    </a>{" "}
                    मा वा ताहाचल, काठमाडौँको विभागमा उजुरी दिनुहोस्। सामान्यतया एक वर्षको हद छ (दफा ६०)।
                  </>
                )}
              </li>
            </ol>
          </div>
        </section>
      )}
    </div>
  );
}
