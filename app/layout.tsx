import { DisplayProvider } from "@/components/display";
import { NepalSky } from "@/components/nepal-scene";
import { FooterSkyline, PageSheet } from "@/components/page-sheet";
import type { Metadata, Viewport } from "next";
import { Geist, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { LangProvider } from "@/components/lang";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"], display: "swap" });

const DESCRIPTION =
  "Photograph a foreign-employment contract. Raksha explains it in Nepali, flags red flags against Nepal's foreign-employment rules, checks the agency against the DoFE register and drafts a complaint. Decision support, not legal advice.";

export const metadata: Metadata = {
  metadataBase: new URL("https://raksha.amplify.app"),
  title: { default: "Raksha · Contract guardian for Nepali migrant workers", template: "%s · Raksha" },
  description: DESCRIPTION,
  applicationName: "Raksha",
  openGraph: {
    type: "website",
    siteName: "Raksha",
    title: "Raksha · Never sign a contract you cannot read",
    description: DESCRIPTION,
    locale: "ne_NP",
  },
  twitter: { card: "summary_large_image", title: "Raksha · Never sign a contract you cannot read", description: DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#081f3f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ne" translate="no" suppressHydrationWarning className={`${geist.variable} ${devanagari.variable} h-full antialiased`}>
      <body className="relative isolate flex min-h-full flex-col overflow-x-clip text-slate-900">
        <NepalSky />
        <LangProvider>
          <DisplayProvider>
          <a
            href="#content"
            className="sr-only z-50 rounded-lg bg-blue-900 px-4 py-2 font-bold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            Skip to content
          </a>
          <Header />
          <main id="content" className="mx-auto w-full max-w-5xl flex-1 px-3 pt-6 sm:px-4 sm:pt-8">
            <PageSheet>{children}</PageSheet>
          </main>
          <FooterSkyline />
          <Footer />
          </DisplayProvider>
        </LangProvider>
      </body>
    </html>
  );
}
