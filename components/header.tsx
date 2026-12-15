"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { UI, useLang, useT } from "./lang";
import { BuildingIcon, FileTextIcon, LanguagesIcon, MenuIcon, ShieldAlertIcon, XIcon } from "./icons";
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

  // Phone menu: closed again after a page change, on Escape, or on a tap outside it.
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const open = menuFor === pathname;
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuFor(null);
    const onDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setMenuFor(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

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
    <header ref={headerRef} className="sticky top-0 z-30 border-b border-slate-300 bg-paper/95 shadow-card backdrop-blur-sm print:hidden">
      {/* Thin navy and crimson rule, from the logo's colours. */}
      <div aria-hidden className="relative h-[3px] bg-gradient-to-r from-blue-900 via-accent to-blue-900" />
      {/* Faint Himal line behind the bar, drawn in the paper's sand tone so it never competes with the links. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-12 w-full text-slate-300/70">
        <path d="M0 52 L90 40 L140 46 L230 24 L290 42 L340 34 L420 50 L520 44 L600 52 L700 46 L790 30 L860 18 L930 36 L990 28 L1070 44 L1140 36 L1200 46 V60 H0Z" fill="currentColor" opacity="0.35" />
        <path d="M0 52 L90 40 L140 46 L230 24 L290 42 L340 34 L420 50 L520 44 L600 52 L700 46 L790 30 L860 18 L930 36 L990 28 L1070 44 L1140 36 L1200 46" fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      </svg>
      </div>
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
              className="hidden min-h-10 items-center whitespace-nowrap rounded-lg bg-blue-900 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-800 sm:inline-flex"
            >
              {t(UI.signIn)}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMenuFor(open ? null : pathname)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={lang === "ne" ? "मेनु" : "Menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-blue-900 transition-colors hover:bg-slate-50 lg:hidden"
          >
            {open ? <XIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Phones and tablets: the links open from the menu button. */}
      {open && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="rise absolute inset-x-0 top-full border-b border-slate-300 bg-paper shadow-lift lg:hidden"
        >
          <ul className="mx-auto max-w-5xl space-y-1 px-3 py-3">
            {items.map(({ href, label, Icon }) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-base font-semibold transition-colors ${
                      active ? "bg-blue-900 text-white" : "text-slate-800 hover:bg-white"
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {label}
                  </Link>
                </li>
              );
            })}
            <li className="border-t border-slate-200 pt-2 sm:hidden">
              {state === "in" ? (
                <button onClick={signOut} className="flex min-h-12 w-full items-center rounded-xl px-3.5 text-base font-semibold text-slate-800 hover:bg-white">
                  {t(UI.signOut)}
                </button>
              ) : (
                state === "out" && (
                  <Link href="/sign-in" className="flex min-h-12 items-center justify-center rounded-xl bg-blue-900 px-4 text-base font-bold text-white hover:bg-blue-800">
                    {t(UI.signIn)}
                  </Link>
                )
              )}
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
