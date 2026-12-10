"use client";
import { use } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { DEMO_CASES, demoResult } from "@/lib/demo";
import { ResultView } from "@/components/result-view";
import { UI, useT } from "@/components/lang";
import { ArrowLeftIcon, DownloadIcon } from "@/components/icons";

export default function DemoPage({ params }: PageProps<"/demo/[slug]">) {
  const { slug } = use(params);
  const t = useT();
  const c = DEMO_CASES.find((d) => d.slug === slug);
  if (!c) notFound();
  return (
    <div className="space-y-5">
      <Link href="/#samples" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-950">
        <ArrowLeftIcon className="h-4 w-4" />
        <span>{t(UI.tryDemo)}</span>
      </Link>
      <ResultView data={demoResult(c.slug)} title={t(c.title)} sample />
      <div className="pt-2">
        <a
          className="glass-button inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-2xs transition-colors hover:bg-slate-50"
          href={c.file}
          download
        >
          <DownloadIcon className="h-4 w-4" />
          <span>{t({ ne: "यो नमूना सम्झौताको PDF", en: "Download this sample contract (PDF)" })}</span>
        </a>
      </div>
    </div>
  );
}
