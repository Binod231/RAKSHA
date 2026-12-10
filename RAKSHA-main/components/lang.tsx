"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Bi } from "@/lib/types";

type Lang = "ne" | "en";
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "ne", setLang: () => {} });

function syncDocumentLanguage(lang: Lang) {
  document.documentElement.lang = lang;
  document.title =
    lang === "ne"
      ? "रक्षा · वैदेशिक रोजगार सम्झौता रक्षक"
      : "Raksha · Contract guardian for Nepali migrant workers";
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ne");
  useEffect(() => {
    const saved = localStorage.getItem("raksha.lang");
    const initialLang = saved === "en" || saved === "ne" ? saved : "ne";
    syncDocumentLanguage(initialLang);
    // Reading localStorage must happen after mount to match the server render.
    if (initialLang !== "ne") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLangState(initialLang);
    }
  }, []);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem("raksha.lang", l);
    syncDocumentLanguage(l);
  }, []);
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

/** Pick the string for the current language. */
export function useT() {
  const { lang } = useLang();
  return useCallback((b: Bi) => b[lang], [lang]);
}

/** Short UI strings. Long content comes from the rules engine and is already bilingual. */
export const UI = {
  tagline: { ne: "सम्झौता पढ्नुअघि हस्ताक्षर नगर्नुहोस्", en: "Never sign a contract you cannot read" },
  signIn: { ne: "साइन इन", en: "Sign in" },
  signUp: { ne: "खाता खोल्नुहोस्", en: "Create account" },
  signOut: { ne: "साइन आउट", en: "Sign out" },
  history: { ne: "मेरा नतिजा", en: "My results" },
  analyze: { ne: "सम्झौता जाँच्नुहोस्", en: "Check a contract" },
  tryDemo: { ne: "नमूना सम्झौताले हेर्नुहोस्", en: "Try a sample contract" },
  email: { ne: "इमेल", en: "Email" },
  password: { ne: "पासवर्ड (कम्तीमा ८ अक्षर)", en: "Password (at least 8 characters)" },
  name: { ne: "नाम", en: "Name" },
  verdictSafe: { ne: "कुनै रातो झण्डा भेटिएन", en: "No red flags found" },
  verdictRisky: { ne: "जोखिमपूर्ण: सोधेर मात्र हस्ताक्षर गर्नुहोस्", en: "Risky: ask questions before signing" },
  verdictNo: { ne: "हस्ताक्षर नगर्नुहोस्", en: "Do not sign" },
  verdictSafeNote: {
    ne: "यसको अर्थ सम्झौता सुरक्षित छ भन्ने होइन। हामीले केही नियम मात्र जाँचेका छौं।",
    en: "This does not prove the contract is safe. We only check a limited set of rules.",
  },
  redFlags: { ne: "रातो झण्डा", en: "Red flags" },
  terms: { ne: "सम्झौताका मुख्य कुरा", en: "Key terms in plain words" },
  questions: { ne: "हस्ताक्षर गर्नुअघि सोध्ने प्रश्न", en: "Questions to ask before signing" },
  complaint: { ne: "उजुरी पत्रको मस्यौदा", en: "Draft complaint letter" },
  offices: { ne: "सम्पर्क गर्ने निकाय", en: "Offices to contact" },
  agency: { ne: "एजेन्सी जाँच", en: "Agency check" },
  copy: { ne: "प्रतिलिपि गर्नुहोस्", en: "Copy" },
  copied: { ne: "प्रतिलिपि भयो", en: "Copied" },
  print: { ne: "प्रिन्ट", en: "Print" },
  share: { ne: "परिवारसँग सेयर गर्नुहोस्", en: "Share with family" },
  stopShare: { ne: "सेयर बन्द गर्नुहोस्", en: "Stop sharing" },
  source: { ne: "स्रोत", en: "Source" },
  action: { ne: "के गर्ने", en: "What to do" },
  why: { ne: "किन समस्या हो", en: "Why it matters" },
  disclaimer: {
    ne: "रक्षा निर्णयमा सहयोग गर्ने उपकरण हो, कानूनी सल्लाह होइन। हस्ताक्षर गर्नुअघि वैदेशिक रोजगार विभाग वा वकिलसँग जाँच गर्नुहोस्। यो नमूना सम्झौताले मात्र प्रदर्शन गरिएको छ।",
    en: "Raksha supports your decision. It is not legal advice. Check with the Department of Foreign Employment or a lawyer before you sign. The demo uses synthetic contracts only.",
  },
  privacy: {
    ne: "तपाईंको फाइल सुरक्षित गरिँदैन। जाँच सकिएपछि फाइल मेटिन्छ; नतिजा मात्र राखिन्छ।",
    en: "Your file is not stored. It is read once and discarded; only the result is kept.",
  },
} satisfies Record<string, Bi>;
