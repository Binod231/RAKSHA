"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { backend } from "@/lib/backend";
import { UI, useLang, useT } from "./lang";
import { LanguagesIcon, ShieldIcon } from "./icons";

export function Header() {
  const t = useT();
  const { lang, setLang } = useLang();
  const pathname = usePathname();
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

  const navLink = (href: string, label: string) => {
    const active = pathname === href || (href !== "/" && pathname.startsWith(href));
    return (
      <Link
        href={href}
        className={`rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
          active ? "bg-blue-50 text-blue-900" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md print:hidden">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="group flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-900 text-white shadow-xs transition-transform group-hover:scale-[1.03]">
            <ShieldIcon className="h-5 w-5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-lg font-extrabold tracking-tight text-slate-900">रक्षा · Raksha</span>
            <span className="text-[11px] font-medium text-slate-500">
              {lang === "ne" ? "वैदेशिक रोजगार सम्झौता रक्षक" : "Contract Guardian"}
            </span>
          </span>
        </Link>

        <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="hidden items-center gap-1 sm:flex">
            {navLink("/analyze", t(UI.analyze))}
            {navLink("/agencies", lang === "ne" ? "एजेन्सी" : "Agencies")}
            {navLink("/verify", lang === "ne" ? "परमिट जाँच" : "Permit check")}
          </div>

          <button
            onClick={() => setLang(lang === "ne" ? "en" : "ne")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
            aria-label="Switch language"
          >
            <LanguagesIcon className="h-4 w-4 text-slate-500" />
            <span>{lang === "ne" ? "English" : "नेपाली"}</span>
          </button>

          {state === "in" && (
            <>
              {navLink("/history", t(UI.history))}
              <button
                onClick={signOut}
                className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                {t(UI.signOut)}
              </button>
            </>
          )}
          {state === "out" && (
            <Link
              href="/sign-in"
              className="rounded-lg bg-blue-900 px-3.5 py-1.5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-blue-800"
            >
              {t(UI.signIn)}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
