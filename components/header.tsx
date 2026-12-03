"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { backend } from "@/lib/backend";
import { UI, useLang, useT } from "./lang";

export function Header() {
  const t = useT();
  const { lang, setLang } = useLang();
  const [state, setState] = useState<"checking" | "out" | "in">("checking");

  useEffect(() => {
    const b = backend();
    b.auth.getSession().then(({ data }) => setState(data?.session?.user ? "in" : "out"));
    const onChange = () => b.auth.getSession().then(({ data }) => setState(data?.session?.user ? "in" : "out"));
    window.addEventListener("raksha-auth", onChange);
    return () => window.removeEventListener("raksha-auth", onChange);
  }, []);

  async function signOut() {
    await backend().auth.signOut();
    window.dispatchEvent(new Event("raksha-auth"));
    window.location.href = "/";
  }

  return (
    <header className="border-b bg-white print:hidden">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-blue-900">
          <span aria-hidden>🛡️</span> रक्षा · Raksha
        </Link>
        <nav className="flex flex-wrap items-center gap-3 text-base">
          <button
            onClick={() => setLang(lang === "ne" ? "en" : "ne")}
            className="rounded border border-slate-400 px-3 py-1 font-medium"
            aria-label="Switch language"
          >
            {lang === "ne" ? "English" : "नेपाली"}
          </button>
          {state === "in" && (
            <>
              <Link href="/history" className="underline">{t(UI.history)}</Link>
              <button onClick={signOut} className="underline">{t(UI.signOut)}</button>
            </>
          )}
          {state === "out" && (
            <Link href="/sign-in" className="rounded bg-blue-900 px-3 py-1 font-medium text-white">
              {t(UI.signIn)}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
