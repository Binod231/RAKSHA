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
      <body className="flex min-h-full flex-col text-slate-900">
        <LangProvider>
          <Header />
          <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:py-10">{children}</main>
          <footer className="border-t border-slate-200 bg-white/90 print:hidden">
            <div className="mx-auto max-w-4xl space-y-3 px-4 py-6 text-sm text-slate-600">
              <Disclaimer />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
                <Link href="/rules" className="transition-colors hover:text-slate-900 hover:underline">
                  Rules and sources
                </Link>
                <span aria-hidden="true">·</span>
                <Link href="/agencies" className="transition-colors hover:text-slate-900 hover:underline">
                  Agency register
                </Link>
                <span aria-hidden="true">·</span>
                <Link href="/verify" className="transition-colors hover:text-slate-900 hover:underline">
                  Permit scam check
                </Link>
                <span aria-hidden="true">·</span>
                <Link href="/impact" className="transition-colors hover:text-slate-900 hover:underline">
                  Impact
                </Link>
                <span aria-hidden="true">·</span>
                <a
                  className="transition-colors hover:text-slate-900 hover:underline"
                  href="https://github.com/Binod231/RAKSHA"
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub
                </a>
              </div>
            </div>
          </footer>
        </LangProvider>
      </body>
    </html>
  );
}
