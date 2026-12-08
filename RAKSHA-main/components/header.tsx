"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { backend, hasBackendConfiguration } from "@/lib/backend";
import { UI, useLang, useT } from "./lang";
import { BuildingIcon, FileTextIcon, LanguagesIcon, ShieldAlertIcon } from "./icons";
import { Logo } from "./logo";
import { LiquidGlassTabBar } from "./ui/liquid-glass-tab-bar";

export function Header() {
  const t = useT();
  const { lang, setLang } = useLang();
  const pathname = usePathname();
  const router = useRouter();
  const backendReady = hasBackendConfiguration();
  const [state, setState] = useState<"checking" | "out" | "in">(backendReady ? "checking" : "out");

  useEffect(() => {
    if (!backendReady) return;
    const b = backend();
    b.auth.getSession().then(({ data }) => setState(data?.session?.user ? "in" : "out"));
    const onChange = () => b.auth.getSession().then(({ data }) => setState(data?.session?.user ? "in" : "out"));
    window.addEventListener("raksha-auth", onChange);
    return () => window.removeEventListener("raksha-auth", onChange);
  }, [backendReady]);

  async function signOut() {
    await backend().auth.signOut();
    window.dispatchEvent(new Event("raksha-auth"));
    router.push("/");
  }

  const items = [
    { href: "/analyze", label: t(UI.analyze), Icon: FileTextIcon },
    { href: "/agencies", label: lang === "ne" ? "एजेन्सी जाँच" : "Agencies", Icon: BuildingIcon },
    { href: "/verify", label: lang === "ne" ? "परमिट जाँच" : "Permit check", Icon: ShieldAlertIcon },
    ...(state === "in" ? [{ href: "/history", label: t(UI.history), Icon: FileTextIcon }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-lg print:hidden">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
        <Link href="/" aria-label="Raksha" className="rounded-lg">
          <Logo sub={lang === "ne" ? "वैदेशिक रोजगार सम्झौता रक्षक" : "Contract Guardian"} />
        </Link>

        <div className="flex items-center gap-1.5">
          <nav className="hidden lg:block" aria-label="Main">
            <LiquidGlassTabBar items={items} pathname={pathname} />
          </nav>
          <button
            onClick={() => setLang(lang === "ne" ? "en" : "ne")}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50"
            aria-label="Switch language"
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
              className="glass-button whitespace-nowrap rounded-lg bg-blue-900 px-4 py-2 text-sm font-bold text-white shadow-card transition-colors hover:bg-blue-800"
            >
              {t(UI.signIn)}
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
