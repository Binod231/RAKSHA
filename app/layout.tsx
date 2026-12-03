import type { Metadata } from "next";
import { Geist, Noto_Sans_Devanagari } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { Header } from "@/components/header";
import { LangProvider } from "@/components/lang";
import { Disclaimer } from "@/components/disclaimer";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"], display: "swap" });

export const metadata: Metadata = {
  title: "Raksha · Contract guardian for Nepali migrant workers",
  description:
    "Photograph a foreign-employment contract. Raksha explains it in Nepali, flags red flags against Nepal's foreign-employment rules, and drafts a complaint. Decision support, not legal advice.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ne" className={`${geist.variable} ${devanagari.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <LangProvider>
          <Header />
          <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">{children}</main>
          <footer className="border-t bg-white print:hidden">
            <div className="mx-auto max-w-3xl space-y-2 px-4 py-4 text-sm text-slate-600">
              <Disclaimer />
              <p>
                <Link href="/rules" className="underline">Rules and sources</Link> ·{" "}
                <a className="underline" href="https://github.com/Binod231/RAKSHA" target="_blank" rel="noreferrer">GitHub</a>
              </p>
            </div>
          </footer>
        </LangProvider>
      </body>
    </html>
  );
}
