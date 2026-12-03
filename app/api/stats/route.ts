import { NextResponse } from "next/server";
import { adminClient } from "@/lib/server";

// Public totals only (no rows, no user data). Counts contracts checked and serious flags found.
export async function GET() {
  const { data, count } = await adminClient()
    .from("analyses")
    .select("flag_count", { count: "exact" })
    .limit(5000);
  const flags = (data as { flag_count: number }[] | null)?.reduce((s, r) => s + (r.flag_count ?? 0), 0) ?? 0;
  return NextResponse.json({ analyses: count ?? 0, flags }, { headers: { "Cache-Control": "public, max-age=60" } });
}
