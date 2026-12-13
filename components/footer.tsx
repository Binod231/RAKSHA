"use client";
import Link from "next/link";
import { Disclaimer } from "./disclaimer";
import { useLang } from "./lang";
import { Logo } from "./logo";
import { FooterSkylineArt } from "./nepal-scene";

export function Footer() {
  const { lang } = useLang();
  const ne = lang === "ne";
  const col = (title: string, links: { href: string; label: string; external?: boolean }[]) => (
    <div>
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            {l.external ? (
              <a className="text-blue-900 transition-colors hover:text-blue-950 hover:underline" href={l.href} target="_blank" rel="noreferrer">
                {l.label}
              </a>
            ) : (
              <Link className="text-blue-900 transition-colors hover:text-blue-950 hover:underline" href={l.href}>
                {l.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <footer className="mt-12 border-t border-slate-200 bg-[#efe6d4] text-slate-700 print:hidden">
      {/* The Himal and temples are drawn inside the footer, behind the links, and stand on the disclaimer bar below. */}
      <div className="relative isolate overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 opacity-70">
          <FooterSkylineArt />
        </div>
        <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#efe6d4] via-[#efe6d4]/70 to-transparent" aria-hidden="true" />
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-x-6 gap-y-8 px-4 pb-36 pt-10 sm:pb-44 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-2 space-y-3 md:col-span-1">
          <Logo sub={ne ? "वैदेशिक रोजगार सम्झौता रक्षक" : "Contract Guardian"} />
          <p className="max-w-xs text-sm leading-relaxed text-slate-600">
            {ne
              ? "नेपाली श्रमिकले बुझ्ने भाषामा सम्झौता पढ्न, नियम जाँच्न र उजुरी गर्न सहयोग।"
              : "Helping Nepali workers read a contract, check the rules and know where to complain."}
          </p>
        </div>
        {col(ne ? "उपकरण" : "Tools", [
          { href: "/analyze", label: ne ? "सम्झौता जाँच्नुहोस्" : "Check a contract" },
          { href: "/verify", label: ne ? "परमिट ठगी जाँच" : "Permit scam check" },
          { href: "/agencies", label: ne ? "एजेन्सी र केन्द्र खोज" : "Agency and centre search" },
          { href: "/learn", label: ne ? "जानुअघि जान्नुहोस्" : "Know before you go" },
        ])}
        {col(ne ? "जानकारी" : "About", [
          { href: "/rules", label: ne ? "नियम र स्रोत" : "Rules and sources" },
          { href: "/impact", label: ne ? "प्रभाव" : "Impact" },
          { href: "/privacy", label: ne ? "गोपनीयता" : "Privacy" },
          { href: "https://github.com/Binod231/RAKSHA", label: "GitHub", external: true },
        ])}
        {col(ne ? "आधिकारिक" : "Official", [
          { href: "https://dofe.gov.np", label: ne ? "वैदेशिक रोजगार विभाग" : "Department of Foreign Employment", external: true },
          { href: "https://ujuri.dofe.gov.np", label: ne ? "अनलाइन उजुरी" : "Online complaints", external: true },
          { href: "https://foreignjob.dofe.gov.np/Home/RecruitmentAgency", label: ne ? "एजेन्सी दर्ता सूची" : "Agency register", external: true },
        ])}
      </div>
      </div>
      <div className="border-t-2 border-[#14284b]/60 bg-[#e7dcc6]">
        <div className="mx-auto max-w-5xl px-4 py-5 text-xs leading-relaxed text-slate-600">
          <Disclaimer />
        </div>
      </div>
    </footer>
  );
}
