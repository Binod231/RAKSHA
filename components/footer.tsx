"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Disclaimer } from "./disclaimer";
import { useLang } from "./lang";
import { Logo } from "./logo";

export function Footer() {
  const { lang } = useLang();
  const ne = lang === "ne";
  const footerRef = useRef<HTMLDivElement>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const revealClass = `transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
    isRevealed ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
  }`;

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  const col = (title: string, links: { href: string; label: string; external?: boolean }[], cls = "") => (
    <div className={cls}>
      <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 lg:text-[9.5px]">{title}</h2>
      <ul className="mt-1 space-y-1 text-xs leading-snug lg:space-y-0.5 lg:text-[10.5px]">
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
    <footer className="mt-12 print:hidden">
      {/* The illustration is the whole footer: links in its empty sky, the notice on its sand strip. No extra height. */}
      {/* The illustration is the whole footer, cropped at the plane. The brand sits on the mountains; every link and the
          notice sit in the open ground below the dotted flight line. */}
      <div ref={footerRef} className="relative isolate flex min-h-[460px] flex-col gap-4 bg-[#f6f0e4] bg-[url(/brand/footer.jpeg)] bg-cover bg-[position:50%_100%] bg-no-repeat px-4 pt-4 lg:block lg:aspect-[2986/587] lg:min-h-0 lg:gap-0 lg:bg-[position:50%_calc(100%+3.2vw)] lg:p-0">
        <div className={`${revealClass} space-y-1.5 lg:absolute lg:left-[11.5%] lg:top-[1%] lg:w-[36vw] lg:origin-top-left lg:scale-[0.7] lg:space-y-0`}>
          {/* Ladder: the tagline starts where "Contract Guardian" ends, one line down. */}
          <Logo
            sub={ne ? "वैदेशिक रोजगार सम्झौता रक्षक" : "Contract Guardian"}
            extra={
              <span className="mt-0.5 hidden lg:flex">
                <span aria-hidden="true" className="invisible shrink-0 text-[11px] font-medium">{ne ? "वैदेशिक रोजगार सम्झौता रक्षक" : "Contract Guardian"}</span>
                <span className="text-[11px] leading-[1.25] text-slate-600">
                  {ne
                ? "नेपाली श्रमिकले बुझ्ने भाषामा सम्झौता पढ्न, नियम जाँच्न र उजुरी गर्न सहयोग।"
                : "Helping Nepali workers read a contract, check the rules and know where to complain."}
                </span>
              </span>
            }
          />
          <p className="text-xs leading-snug text-slate-700 lg:hidden">
            {ne
                ? "नेपाली श्रमिकले बुझ्ने भाषामा सम्झौता पढ्न, नियम जाँच्न र उजुरी गर्न सहयोग।"
                : "Helping Nepali workers read a contract, check the rules and know where to complain."}
          </p>
        </div>
        <div
          className={`${revealClass} grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-3 md:gap-x-10 lg:absolute lg:left-[52.5%] lg:top-[41%] lg:flex lg:-translate-x-1/2 lg:gap-2.5`}
          style={{ transitionDelay: isRevealed ? "100ms" : "0ms" }}
        >
          {col(ne ? "उपकरण" : "Tools", [
            { href: "/analyze", label: ne ? "सम्झौता जाँच्नुहोस्" : "Check a contract" },
            { href: "/verify", label: ne ? "परमिट ठगी जाँच" : "Permit scam check" },
            { href: "/agencies", label: ne ? "एजेन्सी र केन्द्र खोज" : "Agency and centre search" },
            { href: "/learn", label: ne ? "जानुअघि जान्नुहोस्" : "Know before you go" },
          ], "lg:w-[5.6rem]")}
          {col(ne ? "जानकारी" : "About", [
            { href: "/rules", label: ne ? "नियम र स्रोत" : "Rules and sources" },
            { href: "/impact", label: ne ? "प्रभाव" : "Impact" },
            { href: "/privacy", label: ne ? "गोपनीयता" : "Privacy" },
            { href: "https://github.com/Binod231/RAKSHA", label: "GitHub", external: true },
          ], "lg:w-[3.6rem]")}
          {col(ne ? "आधिकारिक" : "Official", [
            { href: "https://dofe.gov.np", label: ne ? "वैदेशिक रोजगार विभाग" : "Department of Foreign Employment", external: true },
            { href: "https://ujuri.dofe.gov.np", label: ne ? "अनलाइन उजुरी" : "Online complaints", external: true },
            { href: "https://foreignjob.dofe.gov.np/Home/RecruitmentAgency", label: ne ? "एजेन्सी दर्ता सूची" : "Agency register", external: true },
          ], "col-span-2 md:col-span-1 lg:w-[5.4rem]")}
        </div>
        <div
          className={`${revealClass} mt-auto pb-2 text-center text-[11px] leading-snug text-slate-700 lg:absolute lg:inset-x-0 lg:bottom-[0.6vw] lg:pb-0 lg:text-[10px]`}
          style={{ transitionDelay: isRevealed ? "200ms" : "0ms" }}
        >
          <Disclaimer />
        </div>
      </div>
    </footer>
  );
}
