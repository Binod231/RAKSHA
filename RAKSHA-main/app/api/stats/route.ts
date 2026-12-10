import { NextResponse } from "next/server";
import { adminClient } from "@/lib/server";

// Public aggregate numbers only: no rows, no user data, no file content.
export async function GET() {
  const { data, count } = await adminClient()
    .from("analyses")
    .select("flag_count, verdict, red_flags, analysis_seconds", { count: "exact" })
    .limit(5000);
  const rows = (data as { flag_count: number; verdict: string; red_flags: { id: string; severity: string }[]; analysis_seconds: number | null }[] | null) ?? [];
  const flags = rows.reduce((s, r) => s + (r.flag_count ?? 0), 0);
  const verdicts: Record<string, number> = { safe: 0, risky: 0, do_not_sign: 0 };
  const byRule: Record<string, number> = {};
  let secs = 0;
  let timed = 0;
  for (const r of rows) {
    verdicts[r.verdict] = (verdicts[r.verdict] ?? 0) + 1;
    for (const f of r.red_flags ?? []) if (f.severity !== "low") byRule[f.id] = (byRule[f.id] ?? 0) + 1;
    if (r.analysis_seconds) {
      secs += Number(r.analysis_seconds);
      timed++;
    }
  }
  const top = Object.entries(byRule).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, n]) => ({ id, n }));
  return NextResponse.json(
    { analyses: count ?? 0, flags, verdicts, top, avgSeconds: timed ? Math.round((secs / timed) * 10) / 10 : null },
    { headers: { "Cache-Control": "public, max-age=30" } },
  );
}
