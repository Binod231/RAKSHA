import { NextResponse } from "next/server";
import { nameTokens } from "@/lib/agency";
import { publicClient } from "@/lib/server";

// Searches the copy of DoFE's public agency register stored in the `agencies` table. Public, read-only.
const COLS = "name, licence_no, status, district, address, snapshot_date";
const ORDER: Record<string, number> = { active: 0, expired: 1, inactive: 2, suspended: 3, blocked: 4 };
const STATUSES = ["active", "blocked", "expired", "inactive", "suspended"] as const;

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const db = publicClient();
  const headers = { "Cache-Control": "public, max-age=60" };

  if (sp.get("stats")) {
    const counts = await Promise.all(
      STATUSES.map(async (s) => {
        const { count } = await db.from("agencies").select("licence_no", { count: "exact", head: true }).eq("status", s);
        return [s, count ?? 0] as const;
      }),
    );
    const { data } = await db.from("agencies").select("snapshot_date").limit(1);
    const total = counts.reduce((n, [, c]) => n + c, 0);
    return NextResponse.json({ total, counts: Object.fromEntries(counts), snapshot: data?.[0]?.snapshot_date ?? null }, { headers });
  }

  const q = (sp.get("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ results: [] }, { headers });

  let rows: { name: string; licence_no: string; status: string; district: string; address: string; snapshot_date: string }[] = [];
  if (/^[0-9/.\s-]+$/.test(q)) {
    // looks like a permission number such as 892/067/068
    const { data } = await db.from("agencies").select(COLS).like("licence_no", `${q.replace(/[\s%_]/g, "")}%`).limit(10);
    rows = data ?? [];
  } else {
    const tokens = nameTokens(q).sort((a, b) => b.length - a.length);
    if (!tokens.length) return NextResponse.json({ results: [] }, { headers });
    // tokens are [a-z0-9] only, so no wildcard or quote can reach the query
    const { data } = await db.from("agencies").select(COLS).ilike("name", `%${tokens[0]}%`).limit(300);
    rows = (data ?? []).filter((r) => tokens.every((t) => r.name.toLowerCase().includes(t)));
  }
  rows.sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9) || a.name.localeCompare(b.name));
  return NextResponse.json({ results: rows.slice(0, 10) }, { headers });
}
