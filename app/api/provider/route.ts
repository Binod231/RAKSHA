import { NextResponse } from "next/server";
import { nameTokens } from "@/lib/agency";
import { hasPublicBackendConfiguration, publicClient } from "@/lib/server";

// Searches the copy of DoFE's public lists of approved medical centres, orientation centres and insurers.
const KINDS = ["medical", "orientation", "insurance"] as const;
const COLS = "kind, name, ref, status, district, address, detail, snapshot_date";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const kind = sp.get("kind") ?? "";
  const headers = { "Cache-Control": "public, max-age=60" };
  if (!(KINDS as readonly string[]).includes(kind)) return NextResponse.json({ results: [] }, { status: 400 });
  const q = (sp.get("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ results: [] }, { headers });
  const tokens = nameTokens(q).sort((a, b) => b.length - a.length);
  if (!tokens.length) return NextResponse.json({ results: [] }, { headers });
  if (!hasPublicBackendConfiguration()) return NextResponse.json({ results: [] }, { headers });
  // tokens are [a-z0-9] only, so no wildcard or quote can reach the query
  const { data } = await publicClient().from("providers").select(COLS).eq("kind", kind).ilike("name", `%${tokens[0]}%`).limit(300);
  const rows = (data ?? [])
    .filter((r) => tokens.every((t) => r.name.toLowerCase().includes(t)))
    .sort((a, b) => Number(b.status === "active") - Number(a.status === "active") || a.name.localeCompare(b.name))
    .slice(0, 10);
  return NextResponse.json({ results: rows }, { headers });
}
