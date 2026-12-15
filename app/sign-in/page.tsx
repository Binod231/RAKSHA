"use client";
// From Uiverse.io by mobinkakei - https://uiverse.io/mobinkakei/big-cougar-25
// MIT License, Copyright (c) mobinkakei (Mobeen)
import { useState, type FormEvent } from "react";
import { backend, hasBackendConfiguration } from "@/lib/backend";
import { UI, useT } from "@/components/lang";
import { LogoMark } from "@/components/logo";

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
  const backendReady = hasBackendConfiguration();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!backendReady) {
      setError(
        t({
          ne: "खाता प्रयोग गर्न Amplify backend कन्फिगर गर्नुहोस्।",
          en: "Configure the Amplify backend to use sign-in or sign-up.",
        }),
      );
      return;
    }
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

  return (
    <section className="rise card mx-auto mt-6 w-full max-w-sm overflow-hidden text-slate-700">
      <div aria-hidden className="h-1 bg-gradient-to-r from-blue-900 via-accent to-blue-900" />
      <header className="flex items-center gap-3 px-6 pb-2 pt-6">
        <LogoMark className="h-11 w-11 drop-shadow-sm" />
        <h1 className="text-2xl font-extrabold leading-snug tracking-tight text-blue-950">
          {mode === "in" ? t(UI.signIn) : t(UI.signUp)}
        </h1>
      </header>
      <p className="px-6 text-sm text-slate-600">
        {t({
          ne: "सम्झौता जाँच्न र नतिजा सुरक्षित राख्न साइन इन चाहिन्छ।",
          en: "Sign in is needed to check a contract and to keep your results.",
        })}
      </p>
      {!backendReady && (
        <p role="status" className="mx-6 mt-4 rounded-lg border border-slate-300 border-l-4 border-l-blue-900 bg-white px-3.5 py-2.5 text-sm text-slate-900">
          {t({
            ne: "स्थानीय पूर्वावलोकन: खाता प्रयोग गर्न Amplify backend कन्फिगर गर्नुहोस्।",
            en: "Local preview: configure an Amplify backend to use accounts.",
          })}
        </p>
      )}
      <form onSubmit={submit} className="flex flex-col gap-4 p-6">
        {mode === "up" && (
          <div className="auth-field">
            <input id="name" name="name" autoComplete="name" placeholder=" " />
            <label htmlFor="name">{t(UI.name)}</label>
          </div>
        )}
        <div className="auth-field">
          <input id="email" name="email" type="email" required autoComplete="email" placeholder=" " />
          <label htmlFor="email">{t(UI.email)}</label>
        </div>
        <div className="auth-field">
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            placeholder=" "
          />
          <label htmlFor="password">{t(UI.password)}</label>
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-900">
            {error}
          </p>
        )}
        <button
          disabled={busy || !backendReady}
          className="w-full select-none rounded-md border-2 border-blue-900 bg-blue-900 px-6 py-3 text-center text-sm font-bold text-paper shadow-[3px_3px_0_rgb(20_40_75/0.22)] transition-transform hover:-translate-y-px active:translate-y-px disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none"
        >
          {busy ? "…" : mode === "in" ? t(UI.signIn) : t(UI.signUp)}
        </button>
      </form>
      <div className="mt-6 flex justify-center px-6 pb-6 text-sm font-light leading-normal">
        <span>
          {mode === "in"
            ? t({ ne: "खाता छैन?", en: "Don't have an account?" })
            : t({ ne: "खाता छ?", en: "Have an account?" })}
        </span>
        <button
          type="button"
          className="ml-1 !bg-transparent !shadow-none !backdrop-blur-none font-bold text-blue-800 transition-colors hover:text-blue-950"
          onClick={() => {
            setMode(mode === "in" ? "up" : "in");
            setError(null);
          }}
        >
          {mode === "in"
            ? t({ ne: "खाता खोल्नुहोस्", en: "Sign up" })
            : t({ ne: "साइन इन गर्नुहोस्", en: "Sign in" })}
        </button>
      </div>
    </section>
  );
}
