"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { UI, useLang, useT } from "./lang";
import { LanguagesIcon } from "./icons";
import { Logo } from "./logo";

export function Header() {
  const t = useT();
  const { lang, setLang } = useLang();
  const pathname = usePathname();
  const [state, setState] = useState<"checking" | "out" | "in">("checking");

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      // The login client is large, so it is loaded after the page is shown rather than with it.
      const { backend } = await import("@/lib/backend");
      const { data } = await backend().auth.getSession();
      if (!cancelled) setState(data?.session?.user ? "in" : "out");
    };
    refresh();
    window.addEventListener("raksha-auth", refresh);
    return () => {
      cancelled = true;
      window.removeEventListener("raksha-auth", refresh);
    };
  }, []);

  async function signOut() {
    const { backend } = await import("@/lib/backend");
    await backend().auth.signOut();
    window.dispatchEvent(new Event("raksha-auth"));
    window.location.href = "/";
  }

  const items = [
    { href: "/analyze", label: t(UI.analyze) },
    { href: "/agencies", label: lang === "ne" ? "एजेन्सी जाँच" : "Agencies" },
    { href: "/verify", label: lang === "ne" ? "परमिट जाँच" : "Permit check" },
    ...(state === "in" ? [{ href: "/history", label: t(UI.history) }] : []),
  ];
  const isActive = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-lg print:hidden">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
        <Link href="/" className="rounded-lg">
          <Logo sub={lang === "ne" ? "वैदेशिक रोजगार सम्झौता रक्षक" : "Contract Guardian"} />
        </Link>

        <nav className="flex items-center gap-1.5" aria-label="Main">
          <div className="hidden items-center gap-0.5 md:flex">
            {items.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                aria-current={isActive(i.href) ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  isActive(i.href) ? "bg-blue-50 text-blue-900" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                }`}
              >
                {i.label}
              </Link>
            ))}
          </div>
          <button
            onClick={() => setLang(lang === "ne" ? "en" : "ne")}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50"
            aria-label={lang === "ne" ? "भाषा बदल्नुहोस्: English" : "Switch language: नेपाली"}
          >
            <LanguagesIcon className="h-4 w-4 text-blue-700" />
            <span>{lang === "ne" ? "English" : "नेपाली"}</span>
          </button>
          {state === "in" && (
            <button
              onClick={signOut}
              className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 sm:block"
            >
              {t(UI.signOut)}
            </button>
          )}
          {state === "out" && (
            <Link
              href="/sign-in"
              className="whitespace-nowrap rounded-lg bg-blue-900 px-4 py-2 text-sm font-bold text-white shadow-card transition-colors hover:bg-blue-800"
            >
              {t(UI.signIn)}
            </Link>
          )}
        </nav>
      </div>

      {/* Phones: the main links as a scrollable row, so nothing is hidden. */}
      <nav aria-label="Sections" className="border-t border-slate-100 md:hidden">
        <div className="mx-auto flex max-w-5xl gap-1.5 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
          {items.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              aria-current={isActive(i.href) ? "page" : undefined}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                isActive(i.href) ? "bg-blue-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {i.label}
            </Link>
          ))}
          {state === "in" && (
            <button onClick={signOut} className="shrink-0 rounded-full bg-slate-100 px-3.5 py-1.5 text-sm font-semibold text-slate-700 sm:hidden">
              {t(UI.signOut)}
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
