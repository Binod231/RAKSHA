"use client";
import { use } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { DEMO_CASES, demoResult } from "@/lib/demo";
import { ResultView } from "@/components/result-view";
import { UI, useT } from "@/components/lang";

export default function DemoPage({ params }: PageProps<"/demo/[slug]">) {
  const { slug } = use(params);
  const t = useT();
  const c = DEMO_CASES.find((d) => d.slug === slug);
  if (!c) notFound();
  return (
    <div className="space-y-4">
      <Link href="/#samples" className="text-sm underline">← {t(UI.tryDemo)}</Link>
      <ResultView data={demoResult(c.slug)} title={t(c.title)} sample />
      <p className="text-sm">
        <a className="underline" href={c.file} download>
          ⬇ {t({ ne: "यो नमूना सम्झौताको PDF", en: "Download this sample contract (PDF)" })}
        </a>
      </p>
    </div>
  );
}
