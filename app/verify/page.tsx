"use client";
import Link from "next/link";
import { useState } from "react";
import { SCAM_QUESTIONS, scamResult, type ScamAnswers } from "@/lib/scam";
import { SOURCES } from "@/lib/sources";
import { useLang, useT } from "@/components/lang";

export default function Verify() {
  const t = useT();
  const { lang } = useLang();
  const en = lang === "en";
  const [a, setA] = useState<ScamAnswers>({});
  const [done, setDone] = useState(false);
  const r = scamResult(a);
  const ready = r.unanswered === 0;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{en ? "Is my permit or job offer a scam?" : "मेरो परमिट वा जागिरको प्रस्ताव ठगी हो?"}</h1>
      <p className="rounded bg-amber-50 px-3 py-2 text-amber-900">
        {en
          ? "Raksha cannot tell you that a permit is genuine. Only DoFE can. This check finds warning signs from the law and from DoFE's own rules, and tells you how to confirm with DoFE."
          : "परमिट असली हो भनेर रक्षाले भन्न सक्दैन: त्यो विभागले मात्र पुष्टि गर्न सक्छ। यो जाँचले कानून र विभागका नियमका आधारमा चेतावनीका संकेत देखाउँछ र विभागमा कसरी पुष्टि गर्ने भन्ने बताउँछ।"}
      </p>

      <ol className="space-y-4">
        {SCAM_QUESTIONS.map((q, i) => (
          <li key={q.id} className="rounded-lg border bg-white p-3">
            <p className="font-medium">{i + 1}. {t(q.q)}</p>
            <div className="mt-2 flex gap-2">
              {(["yes", "no"] as const).map((v) => (
                <button
                  key={v}
                  aria-pressed={a[q.id] === v}
                  onClick={() => { setA({ ...a, [q.id]: v }); setDone(false); }}
                  className={`min-w-24 rounded-lg border-2 px-4 py-2 font-bold ${a[q.id] === v ? "border-blue-900 bg-blue-900 text-white" : "border-slate-400 bg-white"}`}
                >
                  {v === "yes" ? (en ? "Yes" : "हो") : en ? "No" : "होइन"}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>

      <button
        disabled={!ready}
        onClick={() => setDone(true)}
        className="w-full rounded-lg bg-blue-900 px-4 py-3 text-lg font-bold text-white disabled:opacity-50"
      >
        {ready ? (en ? "See result" : "नतिजा हेर्नुहोस्") : en ? `Answer all questions (${r.unanswered} left)` : `सबै प्रश्नको उत्तर दिनुहोस् (${r.unanswered} बाँकी)`}
      </button>

      {done && (
        <section className="space-y-4" data-testid="scam-result">
          <div className={`rounded-xl p-5 text-white ${r.level === "stop" ? "bg-red-700" : r.level === "check" ? "bg-amber-500 text-black" : "bg-slate-700"}`}>
            <p className="text-2xl font-extrabold">
              {r.level === "stop"
                ? en ? "Stop. Do not pay or travel yet." : "रोकिनुहोस्। अहिले पैसा नतिर्नुहोस्, यात्रा नगर्नुहोस्।"
                : r.level === "check"
                  ? en ? "Be careful. Confirm with DoFE first." : "सावधान। पहिले विभागसँग यकिन गर्नुहोस्।"
                  : en ? "No warning signs in your answers." : "तपाईंका उत्तरमा चेतावनीका संकेत भेटिएन।"}
            </p>
            {r.level === "none" && (
              <p className="mt-2 text-sm">
                {en ? "This does not prove the permit is genuine. Confirm it with DoFE using the steps below." : "यसले परमिट असली भएको प्रमाणित गर्दैन। तलका उपायले विभागमा यकिन गर्नुहोस्।"}
              </p>
            )}
          </div>

          {r.hits.length > 0 && (
            <ul className="space-y-3">
              {r.hits.map((h) => (
                <li key={h.id} className={`rounded-lg border-l-4 p-4 ${h.severity === "high" ? "border-red-600 bg-red-50" : "border-amber-500 bg-amber-50"}`}>
                  <p className="text-lg font-semibold">{t(h.title)}</p>
                  <p className="mt-1">{t(h.why)}</p>
                  <p className="mt-2 text-xs text-slate-600">
                    {t({ ne: "स्रोत", en: "Source" })}: <a className="underline" href={h.source.url} target="_blank" rel="noreferrer">{h.source.label}</a>
                  </p>
                </li>
              ))}
            </ul>
          )}

          <div className="rounded-lg border-2 border-slate-800 bg-white p-4">
            <h2 className="mb-2 text-xl font-bold">{en ? "How to confirm with DoFE" : "विभागमा कसरी यकिन गर्ने"}</h2>
            <ol className="list-decimal space-y-2 pl-6">
              <li>{en ? <>Call DoFE: toll free <b>1140</b> or 01-4792671 (contact page); its FERMS page also lists hotline <b>1141</b> and call centre <b>16600150005</b>. Numbers can change, so confirm on dofe.gov.np.</> : <>विभागमा फोन गर्नुहोस्: टोल फ्री <b>1140</b> वा 01-4792671 (सम्पर्क पृष्ठ); FERMS पृष्ठमा हटलाइन <b>1141</b> र कल सेन्टर <b>16600150005</b> पनि छ। नम्बर परिवर्तन हुन सक्छ: dofe.gov.np मा यकिन गर्नुहोस्।</>}</li>
              <li>{en ? <>Log in to your own account at <a className="underline" href={SOURCES.dofeFeims.url} target="_blank" rel="noreferrer">feims.dofe.gov.np</a> with your passport number and check your record yourself. Never give your password or OTP to anyone.</> : <>आफ्नै पासपोर्ट नम्बरले <a className="underline" href={SOURCES.dofeFeims.url} target="_blank" rel="noreferrer">feims.dofe.gov.np</a> मा लगइन गरी आफ्नो विवरण आफैं हेर्नुहोस्। पासवर्ड वा OTP कसैलाई नदिनुहोस्।</>}</li>
              <li>{en ? <>Check the agency, medical centre and training centre on the <Link className="underline" href="/agencies">agency search</Link>.</> : <><Link className="underline" href="/agencies">एजेन्सी खोज</Link>मा एजेन्सी, स्वास्थ्य केन्द्र र तालिम केन्द्र जाँच्नुहोस्।</>}</li>
              <li>{en ? <>Keep every receipt and bank voucher. If you have been cheated, file a complaint at <a className="underline" href={SOURCES.dofeComplaints.url} target="_blank" rel="noreferrer">ujuri.dofe.gov.np</a> or at the Department in Tahachal, Kathmandu. The usual limit is one year (section 60).</> : <>हरेक रसिद र बैंक भौचर राख्नुहोस्। ठगिएको भए <a className="underline" href={SOURCES.dofeComplaints.url} target="_blank" rel="noreferrer">ujuri.dofe.gov.np</a> मा वा ताहाचल, काठमाडौँको विभागमा उजुरी दिनुहोस्। सामान्यतया एक वर्षको हद छ (दफा ६०)।</>}</li>
            </ol>
          </div>
        </section>
      )}
    </div>
  );
}
