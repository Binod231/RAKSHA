"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { UI, useLang, useT } from "./lang";
import { BuildingIcon, FileTextIcon, LanguagesIcon, ShieldAlertIcon } from "./icons";
import { Logo } from "./logo";
import { LiquidGlassTabBar } from "./ui/liquid-glass-tab-bar";

export function Header() {
  const t = useT();
  const { lang, setLang } = useLang();
  const pathname = usePathname();
  // Checked here, not imported from lib/backend, so the large login client stays out of the first load.
  const backendReady = Boolean(process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY);
  const [state, setState] = useState<"checking" | "out" | "in">(backendReady ? "checking" : "out");

  useEffect(() => {
    if (!backendReady) return;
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
  }, [backendReady]);

  async function signOut() {
    const { backend } = await import("@/lib/backend");
    await backend().auth.signOut();
    window.dispatchEvent(new Event("raksha-auth"));
    window.location.href = "/";
  }

  const items = [
    { href: "/analyze", label: t(UI.analyze), Icon: FileTextIcon },
    { href: "/agencies", label: lang === "ne" ? "एजेन्सी जाँच" : "Agencies", Icon: BuildingIcon },
    { href: "/verify", label: lang === "ne" ? "परमिट जाँच" : "Permit check", Icon: ShieldAlertIcon },
    ...(state === "in" ? [{ href: "/history", label: t(UI.history), Icon: FileTextIcon }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 overflow-hidden border-b border-slate-300 bg-paper/95 shadow-card backdrop-blur-sm print:hidden">
      {/* Thin navy and crimson rule, from the logo's colours. */}
      <div aria-hidden className="relative h-[3px] bg-gradient-to-r from-blue-900 via-accent to-blue-900" />
      {/* Faint Himal line behind the bar, drawn in the paper's sand tone so it never competes with the links. */}
      <svg aria-hidden viewBox="0 0 1200 60" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-12 w-full text-slate-300/70">
        <path d="M0 52 L90 40 L140 46 L230 24 L290 42 L340 34 L420 50 L520 44 L600 52 L700 46 L790 30 L860 18 L930 36 L990 28 L1070 44 L1140 36 L1200 46 V60 H0Z" fill="currentColor" opacity="0.35" />
        <path d="M0 52 L90 40 L140 46 L230 24 L290 42 L340 34 L420 50 L520 44 L600 52 L700 46 L790 30 L860 18 L930 36 L990 28 L1070 44 L1140 36 L1200 46" fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="relative mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <Link href="/" className="rounded-lg">
          <Logo sub={lang === "ne" ? "वैदेशिक रोजगार सम्झौता रक्षक" : "Contract Guardian"} />
        </Link>

        <nav className="hidden justify-self-center lg:block" aria-label="Main">
          <LiquidGlassTabBar items={items} pathname={pathname} />
        </nav>

        <div className="flex items-center justify-self-end gap-1.5 lg:gap-3">
          <button
            type="button"
            onClick={() => setLang(lang === "ne" ? "en" : "ne")}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-blue-900 transition-colors hover:bg-slate-50"
          >
            <LanguagesIcon className="h-4 w-4 text-blue-800" />
            <span>{lang === "ne" ? "English" : "नेपाली"}</span>
          </button>
          {state === "in" && (
            <button
              onClick={signOut}
              className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 sm:block"
            >
              {t(UI.signOut)}
            </button>
          )}
          {state === "out" && (
            <Link
              href="/sign-in"
              className="inline-flex min-h-10 items-center whitespace-nowrap rounded-lg bg-blue-900 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-800"
            >
              {t(UI.signIn)}
            </Link>
          )}
        </div>
      </div>

      {/* Phones: the main links as a scrollable row, so nothing is hidden. */}
      <nav aria-label="Main" className="relative border-t border-slate-200 lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
          <LiquidGlassTabBar items={items} pathname={pathname} className="min-w-0 flex-1" />
          {state === "in" && (
            <button onClick={signOut} className="shrink-0 rounded-full bg-slate-100 px-3.5 py-2 text-sm font-semibold text-slate-800 sm:hidden">
              {t(UI.signOut)}
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
