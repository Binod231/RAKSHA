"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { LESSONS, score } from "@/lib/lessons";
import { useLang } from "@/components/lang";
import { ListenButton } from "@/components/listen-button";
import { digits } from "@/lib/format";

/**
 * "Know before you go": six one-minute lessons, each readable aloud, then a six-question quiz.
 * Nothing is sent anywhere: the answers stay in the page.
 */
export default function Learn() {
  const { lang } = useLang();
  const ne = lang === "ne";
  const [answers, setAnswers] = useState<(number | null)[]>(() => LESSONS.map(() => null));
  const [checked, setChecked] = useState(false);
  const resultRef = useRef<HTMLParagraphElement>(null);
  const t = (b: { ne: string; en: string }) => (ne ? b.ne : b.en);
  const answered = answers.filter((a) => a !== null).length;
  const right = score(answers);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8a6d3b]">
          {ne ? "वैदेशिक रोजगारमा जानुअघि" : "Before you go abroad for work"}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">{ne ? "जानुअघि जान्नुहोस्" : "Know before you go"}</h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">
          {ne
            ? "छवटा छोटा पाठ, हरेक एक मिनेटको। सुन्नुहोस् वा पढ्नुहोस्, अनि तलको सानो प्रश्नोत्तरीले आफूलाई जाँच्नुहोस्। हरेक कुराको स्रोत दिइएको छ।"
            : "Six short lessons, about a minute each. Listen or read, then test yourself with the short quiz below. Every fact shows its source."}
        </p>
      </header>

      <ol className="space-y-4">
        {LESSONS.map((l) => (
          <li key={l.id} className="card p-5 sm:p-6" data-testid="lesson">
            <h2 className="text-lg font-bold text-slate-950 sm:text-xl">{t(l.title)}</h2>
            <p className="mt-2 text-base leading-relaxed text-slate-800">{t(l.body)}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <ListenButton id={`lesson-${l.id}`} text={`${t(l.title)}. ${t(l.body)}`} quiet />
              <a href={l.source.url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-900 underline underline-offset-2">
                {ne ? "स्रोत" : "Source"}: {l.source.label}
              </a>
            </div>
          </li>
        ))}
      </ol>

      <section aria-labelledby="quiz-title" className="card p-5 sm:p-6">
        <h2 id="quiz-title" className="text-xl font-bold text-slate-950 sm:text-2xl">
          {ne ? "आफूलाई जाँच्नुहोस्" : "Test yourself"}
        </h2>
        <p className="mt-1 text-sm text-slate-600">{ne ? "उत्तरहरू कतै पठाइँदैन।" : "Your answers are not sent anywhere."}</p>
        <form
          className="mt-4 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            setChecked(true);
            requestAnimationFrame(() => resultRef.current?.focus());
          }}
        >
          {LESSONS.map((l, qi) => {
            const chosen = answers[qi];
            const ok = chosen === l.quiz.answer;
            return (
              <fieldset key={l.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4" data-testid="quiz-question">
                <legend className="px-1 text-base font-bold text-slate-950">
                  {digits(qi + 1, lang)}. {t(l.quiz.question)}
                </legend>
                <div className="mt-2 space-y-2">
                  {l.quiz.options.map((o, oi) => {
                    const id = `q-${l.id}-${oi}`;
                    const isAnswer = oi === l.quiz.answer;
                    const mark = checked ? (isAnswer ? "border-emerald-600 bg-emerald-50" : chosen === oi ? "border-red-400 bg-red-50" : "border-slate-200 bg-white") : chosen === oi ? "border-blue-900 bg-white" : "border-slate-200 bg-white";
                    return (
                      <label key={oi} htmlFor={id} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm text-slate-900 ${mark}`}>
                        <input
                          id={id}
                          type="radio"
                          name={`q-${l.id}`}
                          className="h-4 w-4 accent-[#0e2d58]"
                          checked={chosen === oi}
                          onChange={() => {
                            setAnswers((a) => a.map((x, i) => (i === qi ? oi : x)));
                            setChecked(false);
                          }}
                        />
                        <span>{t(o)}</span>
                      </label>
                    );
                  })}
                </div>
                {checked && (
                  <p className={`mt-2 text-sm font-semibold ${ok ? "text-emerald-800" : "text-red-800"}`}>
                    {ok ? (ne ? "सही। " : "Right. ") : chosen === null ? (ne ? "उत्तर दिइएन। " : "Not answered. ") : ne ? "सही उत्तर माथि हरियोमा छ। " : "The right answer is marked in green. "}
                    <span className="font-normal text-slate-700">{t(l.quiz.explain)}</span>
                  </p>
                )}
              </fieldset>
            );
          })}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="submit" className="btn-primary" disabled={answered === 0}>
              {ne ? "उत्तर जाँच्नुहोस्" : "Check my answers"}
            </button>
            <span className="text-sm text-slate-600">
              {ne ? `${digits(answered, lang)} / ${digits(LESSONS.length, lang)} उत्तर दिइयो` : `${answered} of ${LESSONS.length} answered`}
            </span>
          </div>
        </form>
        {checked && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
            <p ref={resultRef} tabIndex={-1} aria-live="polite" className="text-lg font-bold text-slate-950" data-testid="quiz-score">
              {ne ? `तपाईंले ${digits(LESSONS.length, lang)} मध्ये ${digits(right, lang)} सही गर्नुभयो।` : `You got ${right} of ${LESSONS.length} right.`}
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {right === LESSONS.length
                ? ne
                  ? "राम्रो। अब आफ्नो सम्झौता पनि जाँच्नुहोस्।"
                  : "Well done. Now check your own contract too."
                : ne
                  ? "माथि हरियोमा सही उत्तर हेर्नुहोस्, अनि फेरि प्रयास गर्नुहोस्।"
                  : "See the right answers in green above, then try again."}
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Link href="/analyze" className="btn-primary text-sm">
                {ne ? "आफ्नो सम्झौता जाँच्नुहोस्" : "Check your contract"}
              </Link>
              <Link href="/agencies" className="btn-secondary text-sm">
                {ne ? "एजेन्सी जाँच्नुहोस्" : "Check an agency"}
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
