"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { UI, useLang, useT } from "./lang";
import { BuildingIcon, FileTextIcon, LanguagesIcon, ShieldAlertIcon } from "./icons";
import { Logo } from "./logo";
import { LiquidGlassTabBar } from "./ui/liquid-glass-tab-bar";
import styles from "./header.module.css";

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
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-lg print:hidden">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <Link href="/" aria-label="Raksha" className="rounded-lg">
          <Logo sub={lang === "ne" ? "वैदेशिक रोजगार सम्झौता रक्षक" : "Contract Guardian"} />
        </Link>

        <nav className="hidden justify-self-center lg:block" aria-label="Main">
          <LiquidGlassTabBar items={items} pathname={pathname} />
        </nav>

        <div className="flex items-center justify-self-end gap-1.5 lg:gap-3">
          <button
            type="button"
            onClick={() => setLang(lang === "ne" ? "en" : "ne")}
            className={styles.languageButton}
            aria-label="Switch language"
          >
            <span className={styles.languageButtonInner}>
              <LanguagesIcon className={styles.languageButtonIcon} />
              <span className={styles.languageButtonText}>{lang === "ne" ? "English" : "नेपाली"}</span>
            </span>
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
              className={styles.signInButton}
            >
              <span className={styles.signInButtonTop}>{t(UI.signIn)}</span>
              <span className={styles.signInButtonBottom} aria-hidden="true" />
              <span className={styles.signInButtonBase} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      {/* Phones: the main links as a scrollable row, so nothing is hidden. */}
      <nav aria-label="Main" className="border-t border-slate-100 lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
          <LiquidGlassTabBar items={items} pathname={pathname} className="min-w-0 flex-1" />
          {state === "in" && (
            <button onClick={signOut} className="shrink-0 rounded-full bg-slate-100 px-3.5 py-2 text-sm font-semibold text-slate-700 sm:hidden">
              {t(UI.signOut)}
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
