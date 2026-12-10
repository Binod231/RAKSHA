import { NextResponse } from "next/server";
import { defaultPeriod, type DistrictCount, type Period } from "@/lib/migration";
import { hasPublicBackendConfiguration, publicClient } from "@/lib/server";

// Labour approvals by district for the home-page map. Public figures only, from DoFE and the Ministry of Labour.
//   GET /api/migration               -> all periods, plus the districts of the default period (latest month)
//   GET /api/migration?period=<key>  -> the same, for that period
//   GET /api/migration?sources=1     -> source URLs already loaded (used by the daily sync to skip known reports)
const cache = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  if (!hasPublicBackendConfiguration()) return NextResponse.json({ periods: [], period: null, districts: [], sources: [] });
  const db = publicClient();
  const { data: rows, error } = await db
    .from("migration_periods")
    .select("key, kind, label_ne, label_en, start_date, end_date, source_url, source_title, total_new, total_all")
    .order("end_date", { ascending: false });
  if (error) return NextResponse.json({ error: { code: "DB", message: "could not read periods" } }, { status: 502 });
  const periods = (rows ?? []) as Period[];
  if (sp.get("sources")) {
    return NextResponse.json({ sources: periods.map((p) => p.source_url) }, { headers: { "Cache-Control": "no-store" } });
  }
  const want = sp.get("period");
  const period = (want && periods.find((p) => p.key === want)) || defaultPeriod(periods);
  if (!period) return NextResponse.json({ periods, period: null, districts: [] }, { headers: cache });
  const { data } = await db
    .from("migration_districts")
    .select("district, new_male, new_female, new_total, all_male, all_female, all_total")
    .eq("period_key", period.key);
  return NextResponse.json({ periods, period: period.key, districts: (data ?? []) as DistrictCount[] }, { headers: cache });
}
