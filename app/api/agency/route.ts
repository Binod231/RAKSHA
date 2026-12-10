import { NextResponse } from "next/server";
import { nameTokens } from "@/lib/agency";
import { liveAgencies } from "@/lib/dofe";
import { hasPublicBackendConfiguration, publicClient } from "@/lib/server";
import { applyAgencies } from "@/lib/syncdb";

// Agency search. Asks DoFE's own site first so the status is current, stores anything that changed, and falls back
// to our last copy if DoFE is slow or down. Also serves register totals and the feed of recent changes.
const COLS = "name, licence_no, status, district, address, snapshot_date, status_changed_at";
const ORDER: Record<string, number> = { active: 0, expired: 1, inactive: 2, suspended: 3, blocked: 4 };
const STATUSES = ["active", "blocked", "expired", "inactive", "suspended"] as const;

type Row = { name: string; licence_no: string; status: string; district: string; address: string; snapshot_date?: string };
const sortRows = (rows: Row[]) => rows.sort((a, b) => (ORDER[a.status] ?? 9) - (ORDER[b.status] ?? 9) || a.name.localeCompare(b.name));

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;

  if (sp.get("stats")) {
    if (!hasPublicBackendConfiguration()) {
      return NextResponse.json(
        { total: 0, counts: Object.fromEntries(STATUSES.map((status) => [status, 0])), lastSync: null },
        { headers: { "Cache-Control": "public, max-age=60" } },
      );
    }
    const db = publicClient();
    const counts = await Promise.all(
      STATUSES.map(async (s) => {
        const { count } = await db.from("agencies").select("licence_no", { count: "exact", head: true }).eq("status", s);
        return [s, count ?? 0] as const;
      }),
    );
    const { data: runs } = await db.from("sync_runs").select("finished_at, summary").eq("ok", true).order("finished_at", { ascending: false }).limit(2);
    const total = counts.reduce((n, [, c]) => n + c, 0);
    return NextResponse.json(
      { total, counts: Object.fromEntries(counts), lastSync: (runs as { finished_at: string }[] | null)?.[0]?.finished_at ?? null },
      { headers: { "Cache-Control": "public, max-age=60" } },
    );
  }

  if (sp.get("changes")) {
    if (!hasPublicBackendConfiguration()) {
      return NextResponse.json({ changes: [] }, { headers: { "Cache-Control": "public, max-age=60" } });
    }
    const db = publicClient();
    const { data } = await db.from("agency_changes").select("kind, ref, name, old_status, new_status, changed_at").order("changed_at", { ascending: false }).limit(15);
    return NextResponse.json({ changes: data ?? [] }, { headers: { "Cache-Control": "public, max-age=60" } });
  }

  const q = (sp.get("q") ?? "").trim().slice(0, 60);
  const none = { "Cache-Control": "no-store" };
  if (q.length < 2) return NextResponse.json({ results: [], live: false }, { headers: none });
  const isNo = /^[0-9/.\s-]+$/.test(q);
  const tokens = isNo ? [] : nameTokens(q).sort((a, b) => b.length - a.length);
  if (!isNo && !tokens.length) return NextResponse.json({ results: [], live: false }, { headers: none });

  // 1) DoFE, live
  const liveRows = await liveAgencies(isNo ? { permissionNo: q.replace(/\s+/g, "") } : { name: tokens[0] });
  if (liveRows) {
    let rows: Row[] = liveRows;
    if (!isNo) rows = rows.filter((r) => tokens.every((t) => r.name.toLowerCase().includes(t)));
    else rows = rows.filter((r) => r.licence_no.replace(/\s+/g, "").startsWith(q.replace(/\s+/g, "")));
    const out = sortRows(rows).slice(0, 10);
    applyAgencies(out).catch((e) => console.error("live apply failed", e instanceof Error ? e.message : e));
    return NextResponse.json({ results: out.map((r) => ({ ...r, snapshot_date: new Date().toISOString().slice(0, 10) })), live: true }, { headers: none });
  }

  // 2) our last copy
  if (!hasPublicBackendConfiguration()) {
    return NextResponse.json({ results: [], live: false }, { headers: none });
  }
  const db = publicClient();
  let rows: Row[] = [];
  if (isNo) {
    const { data } = await db.from("agencies").select(COLS).like("licence_no", `${q.replace(/[\s%_]/g, "")}%`).limit(10);
    rows = (data as Row[] | null) ?? [];
  } else {
    // tokens are [a-z0-9] only, so no wildcard or quote can reach the query
    const { data } = await db.from("agencies").select(COLS).ilike("name", `%${tokens[0]}%`).limit(300);
    rows = ((data as Row[] | null) ?? []).filter((r) => tokens.every((t) => r.name.toLowerCase().includes(t)));
  }
  return NextResponse.json({ results: sortRows(rows).slice(0, 10), live: false }, { headers: none });
}
