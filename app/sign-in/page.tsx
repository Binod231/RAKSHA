"use client";
import { useState, type FormEvent } from "react";
import { backend } from "@/lib/backend";
import { UI, useT } from "@/components/lang";
import { ShieldIcon } from "@/components/icons";

const MESSAGES: Record<string, { ne: string; en: string }> = {
  INVALID_EMAIL_OR_PASSWORD: { ne: "इमेल वा पासवर्ड मिलेन।", en: "Email or password is wrong." },
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: {
    ne: "यो इमेलको खाता पहिल्यै छ। साइन इन गर्नुहोस्।",
    en: "An account with this email exists. Sign in instead.",
  },
  PASSWORD_TOO_SHORT: { ne: "पासवर्ड कम्तीमा ८ अक्षरको हुनुपर्छ।", en: "Password must be at least 8 characters." },
};

export default function SignIn() {
  const t = useT();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    const auth = backend().auth;
    const { error: err } =
      mode === "up"
        ? await auth.signUp.email({ email, password, name: String(f.get("name") || email.split("@")[0]) })
        : await auth.signIn.email({ email, password });
    setBusy(false);
    if (err) {
      const m = MESSAGES[String(err.code)];
      setError(
        m
          ? t(m)
          : err.status === 0
            ? t({ ne: "सर्भरसँग जोडिन सकिएन।", en: "Cannot reach the server." })
            : t({ ne: "केही गडबड भयो। फेरि प्रयास गर्नुहोस्।", en: "Something went wrong. Please try again." }),
      );
      return;
    }
    window.dispatchEvent(new Event("raksha-auth"));
    const next = new URLSearchParams(window.location.search).get("next");
    window.location.href = next && next.startsWith("/") && !next.startsWith("//") ? next : "/analyze";
  }

  const input =
    "mt-1 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2.5 text-base text-slate-900 focus:border-blue-800 focus:bg-white";
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-900">
        <ShieldIcon className="h-6 w-6" />
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">
        {mode === "in" ? t(UI.signIn) : t(UI.signUp)}
      </h1>
      <p className="mt-1.5 text-sm text-slate-600">
        {t({
          ne: "सम्झौता जाँच्न र नतिजा सुरक्षित राख्न साइन इन चाहिन्छ।",
          en: "Sign in is needed to check a contract and to keep your results.",
        })}
      </p>
      <form onSubmit={submit} className="mt-5 space-y-4">
        {mode === "up" && (
          <label className="block text-sm">
            <span className="font-semibold text-slate-700">{t(UI.name)}</span>
            <input name="name" autoComplete="name" className={input} />
          </label>
        )}
        <label className="block text-sm">
          <span className="font-semibold text-slate-700">{t(UI.email)}</span>
          <input name="email" type="email" required autoComplete="email" className={input} />
        </label>
        <label className="block text-sm">
          <span className="font-semibold text-slate-700">{t(UI.password)}</span>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            className={input}
          />
        </label>
        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900">
            {error}
          </p>
        )}
        <button
          disabled={busy}
          className="w-full rounded-xl bg-blue-900 px-4 py-3 text-base font-bold text-white shadow-xs transition-colors hover:bg-blue-800 disabled:opacity-60"
        >
          {busy ? "…" : mode === "in" ? t(UI.signIn) : t(UI.signUp)}
        </button>
      </form>
      <div className="mt-5 border-t border-slate-100 pt-4 text-sm">
        <button
          className="font-semibold text-blue-800 underline underline-offset-2 hover:text-blue-950"
          onClick={() => {
            setMode(mode === "in" ? "up" : "in");
            setError(null);
          }}
        >
          {mode === "in"
            ? t({ ne: "खाता छैन? खाता खोल्नुहोस्", en: "No account? Create one" })
            : t({ ne: "खाता छ? साइन इन गर्नुहोस्", en: "Have an account? Sign in" })}
        </button>
      </div>
    </div>
  );
}
