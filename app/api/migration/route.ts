import { NextResponse } from "next/server";
import { defaultPeriod, type DistrictCount, type Period } from "@/lib/migration";
import type { CountryCount, ProvinceCountry } from "@/lib/destinations";
import { hasPublicBackendConfiguration, publicClient } from "@/lib/server";

// Labour approvals by district for the home-page map. Public figures only, from DoFE and the Ministry of Labour.
//   GET /api/migration               -> all periods, plus the districts of the default period (latest month)
//   GET /api/migration?period=<key>  -> the same, for that period
//   GET /api/migration?sources=1     -> source URLs already loaded (used by the daily sync to skip known reports)
const cache = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  if (!hasPublicBackendConfiguration()) return NextResponse.json({ periods: [], period: null, districts: [], countries: [], sources: [] });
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
  if (!period) return NextResponse.json({ periods, period: null, districts: [], countries: [] }, { headers: cache });
  const cols = "new_male, new_female, new_total, all_male, all_female, all_total";
  const [{ data }, { data: countries }, { data: provinceCountries }] = await Promise.all([
    db.from("migration_districts").select(`district, ${cols}`).eq("period_key", period.key),
    db.from("migration_countries").select(`country, name_en, ${cols}`).eq("period_key", period.key).order("all_total", { ascending: false }),
    db.from("migration_province_countries").select("province, country, name_en, rank, new_total").eq("period_key", period.key).order("rank"),
  ]);
  return NextResponse.json(
    {
      periods,
      period: period.key,
      districts: (data ?? []) as DistrictCount[],
      countries: (countries ?? []) as CountryCount[],
      provinceCountries: (provinceCountries ?? []) as ProvinceCountry[],
    },
    { headers: cache },
  );
}
